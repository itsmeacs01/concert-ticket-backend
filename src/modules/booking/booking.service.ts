import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { createHash } from 'crypto';
import { v7 as uuidv7 } from 'uuid';
import { runInTransaction } from '../../shared';
import { CacheKeys, RedisService } from '../../infra/redis';
import { CreateBookingDto } from './dto/create-booking.dto';
import {
  Booking,
  BookingStatus,
  PaymentStatus,
} from './entities/booking.entity';
import { BookingItem } from '../booking-item/entities/booking-item.entity';
import { Event, EventStatus } from '../event/entities/event.entity';
import { TicketTier } from '../ticket-tier/entities/ticket-tier.entity';
import { Ticket, TicketStatus } from '../ticket/entities/ticket.entity';
import { PaymentService } from './payment.service';
import { User } from '../user/entities/user.entity';

const HOLD_WINDOW_MS = 15 * 60 * 1000;

interface LineItem {
  tierId: string;
  quantity: number;
  unitPriceCents: number;
  subtotalCents: number;
}

interface TransactionOutcome {
  bookingId: string;
  eventId: string;
  replayed: boolean;
}

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(Booking)
    private readonly bookingRepo: Repository<Booking>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly paymentService: PaymentService,
    private readonly redisService: RedisService,
  ) {}

  async create(
    dto: CreateBookingDto,
    idempotencyKey: string,
  ): Promise<Booking> {
    const key = idempotencyKey?.trim();
    if (!key) {
      throw new UnprocessableEntityException(
        'Idempotency-Key header is required',
      );
    }
    this.assertNoDuplicateTiers(dto.items);

    const outcome = await runInTransaction(this.dataSource, (manager) =>
      this.runBooking(manager, dto, key),
    );

    if (!outcome.replayed) {
      await this.redisService.del(
        CacheKeys.availability.byEventId(outcome.eventId),
      );
    }

    return this.getById(outcome.bookingId);
  }

  private async runBooking(
    manager: EntityManager,
    dto: CreateBookingDto,
    idempotencyKey: string,
  ): Promise<TransactionOutcome> {
    const userId = await this.upsertUser(manager, dto.email, dto.fullName);

    const { event, tiers } = await this.loadAndValidate(manager, dto);
    const { lineItems, totalCents, currency } = this.buildLineItems(dto, tiers);

    const bookingId = uuidv7();
    const expiresAt = new Date(Date.now() + HOLD_WINDOW_MS);
    const replay = await this.insertBookingOrFindReplay(manager, {
      bookingId,
      userId,
      eventId: event.id,
      currency,
      totalCents,
      idempotencyKey,
      requestHash: this.hashRequest(dto),
      expiresAt,
    });
    if (replay) {
      return { bookingId: replay, eventId: event.id, replayed: true };
    }

    const heldTicketIds = await this.reserveTickets(
      manager,
      dto,
      bookingId,
      expiresAt,
    );
    await this.persistItems(manager, bookingId, event.id, lineItems);

    const payment = this.paymentService.charge({
      amountCents: totalCents,
      currency,
    });
    if (payment.status === PaymentStatus.FAILED) {
      throw new HttpException(
        'Payment was declined. Please try again.',
        HttpStatus.PAYMENT_REQUIRED,
      );
    }

    await this.confirmTickets(manager, heldTicketIds);
    await manager.update(Booking, bookingId, {
      status: BookingStatus.CONFIRMED,
      paymentStatus: PaymentStatus.SUCCESS,
      paymentRef: payment.paymentRef,
    });

    return { bookingId, eventId: event.id, replayed: false };
  }

  private async upsertUser(
    manager: EntityManager,
    email: string,
    fullName: string,
  ): Promise<string> {
    const rows = await manager.query<Array<{ id: string }>>(
      `INSERT INTO users (id, email, full_name, created_at, updated_at)
       VALUES ($1, $2, $3, now(), now())
       ON CONFLICT (email) WHERE deleted_at IS NULL
       DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = now()
       RETURNING id`,
      [uuidv7(), email, fullName],
    );
    return rows[0].id;
  }

  private async loadAndValidate(
    manager: EntityManager,
    dto: CreateBookingDto,
  ): Promise<{ event: Event; tiers: Map<string, TicketTier> }> {
    const event = await manager
      .getRepository(Event)
      .findOne({ where: { id: dto.eventId } });
    if (!event) {
      throw new NotFoundException(`Event ${dto.eventId} not found`);
    }
    if (event.status !== EventStatus.PUBLISHED) {
      throw new UnprocessableEntityException('Event is not open for booking');
    }
    const now = new Date();
    if (now < event.bookingStartsAt || now > event.bookingEndsAt) {
      throw new UnprocessableEntityException(
        'Booking window is closed for this event',
      );
    }

    const tierIds = dto.items.map((item) => item.tierId);
    const tierRows = await manager.getRepository(TicketTier).find({
      where: tierIds.map((id) => ({ id, eventId: dto.eventId })),
    });
    const tiers = new Map(tierRows.map((tier) => [tier.id, tier]));

    for (const item of dto.items) {
      const tier = tiers.get(item.tierId);
      if (!tier) {
        throw new NotFoundException(
          `Tier ${item.tierId} not found for this event`,
        );
      }
      if (item.quantity > tier.maxPerBooking) {
        throw new UnprocessableEntityException(
          `Tier "${tier.name}" allows at most ${tier.maxPerBooking} tickets per booking`,
        );
      }
    }

    return { event, tiers };
  }

  private buildLineItems(
    dto: CreateBookingDto,
    tiers: Map<string, TicketTier>,
  ): { lineItems: LineItem[]; totalCents: number; currency: string } {
    const lineItems = dto.items.map((item) => {
      const tier = tiers.get(item.tierId)!;
      return {
        tierId: item.tierId,
        quantity: item.quantity,
        unitPriceCents: tier.priceCents,
        subtotalCents: tier.priceCents * item.quantity,
      };
    });
    const totalCents = lineItems.reduce((sum, li) => sum + li.subtotalCents, 0);
    const currency = tiers.get(dto.items[0].tierId)!.currency;
    return { lineItems, totalCents, currency };
  }

  private async insertBookingOrFindReplay(
    manager: EntityManager,
    row: {
      bookingId: string;
      userId: string;
      eventId: string;
      currency: string;
      totalCents: number;
      idempotencyKey: string;
      requestHash: string;
      expiresAt: Date;
    },
  ): Promise<string | null> {
    const inserted = await manager.query<Array<{ id: string }>>(
      `INSERT INTO bookings
         (id, user_id, event_id, currency, status, total_cents, idempotency_key, request_hash, payment_status, expires_at, created_at, updated_at)
       VALUES ($1, $2, $3, $4, 'PENDING', $5, $6, $7, 'PENDING', $8, now(), now())
       ON CONFLICT (user_id, idempotency_key) WHERE deleted_at IS NULL
       DO NOTHING
       RETURNING id`,
      [
        row.bookingId,
        row.userId,
        row.eventId,
        row.currency,
        row.totalCents,
        row.idempotencyKey,
        row.requestHash,
        row.expiresAt,
      ],
    );

    if (inserted.length > 0) {
      return null;
    }

    const existing = await manager.query<
      Array<{ id: string; request_hash: string | null }>
    >(
      `SELECT id, request_hash FROM bookings
       WHERE user_id = $1 AND idempotency_key = $2 AND deleted_at IS NULL
       LIMIT 1`,
      [row.userId, row.idempotencyKey],
    );
    if (existing.length === 0) {
      throw new ConflictException(
        'Could not resolve the idempotent booking — please retry.',
      );
    }
    if (
      existing[0].request_hash &&
      existing[0].request_hash !== row.requestHash
    ) {
      throw new ConflictException(
        'This Idempotency-Key was already used for a different request.',
      );
    }
    return existing[0].id;
  }

  private async reserveTickets(
    manager: EntityManager,
    dto: CreateBookingDto,
    bookingId: string,
    heldUntil: Date,
  ): Promise<string[]> {
    const heldTicketIds: string[] = [];

    for (const item of dto.items) {
      const picked = await manager.query<Array<{ id: string }>>(
        `SELECT id FROM tickets
         WHERE tier_id = $1 AND status = 'AVAILABLE' AND deleted_at IS NULL
         ORDER BY id
         FOR UPDATE SKIP LOCKED
         LIMIT $2`,
        [item.tierId, item.quantity],
      );

      if (picked.length < item.quantity) {
        throw new ConflictException(
          'Not enough tickets available — just sold out.',
        );
      }

      const ids = picked.map((p) => p.id);
      const result = await manager
        .createQueryBuilder()
        .update(Ticket)
        .set({ status: TicketStatus.HELD, bookingId, heldUntil })
        .where('id IN (:...ids)', { ids })
        .andWhere('status = :status', { status: TicketStatus.AVAILABLE })
        .execute();
      if (result.affected !== ids.length) {
        throw new InternalServerErrorException(
          'Ticket hold failed to apply consistently',
        );
      }
      heldTicketIds.push(...ids);
    }

    return heldTicketIds;
  }

  private async persistItems(
    manager: EntityManager,
    bookingId: string,
    eventId: string,
    lineItems: LineItem[],
  ): Promise<void> {
    const repo = manager.getRepository(BookingItem);
    const items = lineItems.map((li) =>
      repo.create({
        bookingId,
        eventId,
        tierId: li.tierId,
        quantity: li.quantity,
        unitPriceCents: li.unitPriceCents,
        subtotalCents: li.subtotalCents,
      }),
    );
    await repo.save(items);
  }

  private async confirmTickets(
    manager: EntityManager,
    ticketIds: string[],
  ): Promise<void> {
    const result = await manager
      .createQueryBuilder()
      .update(Ticket)
      .set({ status: TicketStatus.BOOKED, heldUntil: null })
      .where('id IN (:...ids)', { ids: ticketIds })
      .andWhere('status = :status', { status: TicketStatus.HELD })
      .execute();
    if (result.affected !== ticketIds.length) {
      throw new InternalServerErrorException(
        'Ticket confirmation failed to apply consistently',
      );
    }
  }

  private assertNoDuplicateTiers(items: CreateBookingDto['items']): void {
    const seen = new Set<string>();
    for (const item of items) {
      if (seen.has(item.tierId)) {
        throw new UnprocessableEntityException(
          `Duplicate tier ${item.tierId} — combine quantities into a single item`,
        );
      }
      seen.add(item.tierId);
    }
  }

  private hashRequest(dto: CreateBookingDto): string {
    const normalized = JSON.stringify({
      eventId: dto.eventId,
      items: [...dto.items]
        .map((item) => ({ tierId: item.tierId, quantity: item.quantity }))
        .sort((a, b) => a.tierId.localeCompare(b.tierId)),
    });
    return createHash('sha256').update(normalized).digest('hex');
  }

  async getById(id: string): Promise<Booking> {
    const booking = await this.bookingRepo.findOne({
      where: { id },
      relations: { items: { tier: true }, event: true },
    });
    if (!booking) {
      throw new NotFoundException(`Booking ${id} not found`);
    }
    return booking;
  }

  async findByEmail(email: string): Promise<Booking[]> {
    const user = await this.userRepo.findOne({ where: { email } });
    if (!user) {
      return [];
    }
    return this.bookingRepo.find({
      where: { userId: user.id },
      relations: { items: { tier: true }, event: true },
      order: { createdAt: 'DESC' },
    });
  }
}
