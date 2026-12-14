import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RedisService, CacheKeys, CacheTTL } from '../../infra/redis';
import { Event, EventStatus } from './entities/event.entity';
import { TicketTier } from '../ticket-tier/entities/ticket-tier.entity';
import { Ticket, TicketStatus } from '../ticket/entities/ticket.entity';

export interface TierAvailability {
  tierId: string;
  name: string;
  priceCents: number;
  currency: string;
  maxPerBooking: number;
  available: number;
}

@Injectable()
export class EventService {
  constructor(
    @InjectRepository(Event) private readonly eventRepo: Repository<Event>,
    @InjectRepository(TicketTier)
    private readonly tierRepo: Repository<TicketTier>,
    @InjectRepository(Ticket) private readonly ticketRepo: Repository<Ticket>,
    private readonly redisService: RedisService,
  ) {}

  findAll(): Promise<Event[]> {
    return this.eventRepo
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.ticketTiers', 'tier')
      .where('event.status = :status', { status: EventStatus.PUBLISHED })
      .orderBy('event.startsAt', 'ASC')
      .addOrderBy('tier.displayOrder', 'ASC')
      .getMany();
  }

  async findBySlug(slug: string): Promise<Event> {
    const event = await this.eventRepo
      .createQueryBuilder('event')
      .leftJoinAndSelect('event.ticketTiers', 'tier')
      .where('event.slug = :slug', { slug })
      .andWhere('event.status = :status', { status: EventStatus.PUBLISHED })
      .orderBy('tier.displayOrder', 'ASC')
      .getOne();

    if (!event) {
      throw new NotFoundException(`Event ${slug} not found`);
    }
    return event;
  }

  async getAvailabilityBySlug(slug: string): Promise<TierAvailability[]> {
    const eventId = await this.resolvePublishedIdBySlug(slug);
    return this.redisService.wrap(
      CacheKeys.availability.byEventId(eventId),
      () => this.computeAvailability(eventId),
      CacheTTL.AVAILABILITY,
    );
  }

  private async resolvePublishedIdBySlug(slug: string): Promise<string> {
    const event = await this.eventRepo.findOne({
      where: { slug },
      select: { id: true, status: true },
    });
    if (!event || event.status !== EventStatus.PUBLISHED) {
      throw new NotFoundException(`Event ${slug} not found`);
    }
    return event.id;
  }

  private async computeAvailability(
    eventId: string,
  ): Promise<TierAvailability[]> {
    const tiers = await this.tierRepo.find({
      where: { eventId },
      order: { displayOrder: 'ASC' },
    });
    if (tiers.length === 0) {
      return [];
    }

    const counts = await this.ticketRepo
      .createQueryBuilder('ticket')
      .select('ticket.tierId', 'tierId')
      .addSelect('COUNT(*)', 'available')
      .where('ticket.eventId = :eventId', { eventId })
      .andWhere('ticket.status = :status', { status: TicketStatus.AVAILABLE })
      .groupBy('ticket.tierId')
      .getRawMany<{ tierId: string; available: string }>();

    const availableByTier = new Map(
      counts.map((row) => [row.tierId, Number(row.available)]),
    );

    return tiers.map((tier) => ({
      tierId: tier.id,
      name: tier.name,
      priceCents: tier.priceCents,
      currency: tier.currency,
      maxPerBooking: tier.maxPerBooking,
      available: availableByTier.get(tier.id) ?? 0,
    }));
  }
}
