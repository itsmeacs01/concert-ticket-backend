import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, EntityManager } from 'typeorm';
import { runInTransaction } from '../../shared';
import { CacheKeys, RedisService } from '../../infra/redis';
import { Ticket, TicketStatus } from '../ticket/entities/ticket.entity';
import { Booking, BookingStatus } from '../booking/entities/booking.entity';

interface SweepResult {
  affectedEventIds: string[];
  releasedTickets: number;
  cancelledBookings: number;
}

@Injectable()
export class HoldExpirySweeper {
  private readonly logger = new Logger(HoldExpirySweeper.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly redisService: RedisService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async sweep(): Promise<void> {
    let result: SweepResult;
    try {
      result = await runInTransaction(this.dataSource, (manager) =>
        this.reclaimExpired(manager),
      );
    } catch (error) {
      this.logger.error('Hold-expiry sweep failed', error);
      return;
    }

    const { affectedEventIds, releasedTickets, cancelledBookings } = result;
    if (releasedTickets === 0 && cancelledBookings === 0) {
      return;
    }

    if (affectedEventIds.length === 0) {
      this.logger.warn(
        `Sweep reclaimed ${releasedTickets} ticket(s)/${cancelledBookings} booking(s) but found no event ids to invalidate — availability cache may be stale`,
      );
      return;
    }

    await Promise.all(
      affectedEventIds.map((eventId) =>
        this.redisService.del(CacheKeys.availability.byEventId(eventId)),
      ),
    );

    this.logger.log(
      `Hold-expiry sweep: released ${releasedTickets} ticket(s), cancelled ${cancelledBookings} booking(s) across ${affectedEventIds.length} event(s)`,
    );
  }

  private async reclaimExpired(manager: EntityManager): Promise<SweepResult> {
    const ticketResult = await manager
      .createQueryBuilder()
      .update(Ticket)
      .set({ status: TicketStatus.AVAILABLE, bookingId: null, heldUntil: null })
      .where('status = :held', { held: TicketStatus.HELD })
      .andWhere('held_until IS NOT NULL AND held_until < now()')
      .andWhere('deleted_at IS NULL')
      .returning('event_id')
      .execute();

    const bookingResult = await manager
      .createQueryBuilder()
      .update(Booking)
      .set({ status: BookingStatus.CANCELLED })
      .where('status = :pending', { pending: BookingStatus.PENDING })
      .andWhere('expires_at IS NOT NULL AND expires_at < now()')
      .andWhere('deleted_at IS NULL')
      .returning('event_id')
      .execute();

    const eventIds = new Set<string>([
      ...this.eventIdsFrom(ticketResult.raw),
      ...this.eventIdsFrom(bookingResult.raw),
    ]);

    return {
      affectedEventIds: [...eventIds],
      releasedTickets: ticketResult.affected ?? 0,
      cancelledBookings: bookingResult.affected ?? 0,
    };
  }

  private eventIdsFrom(raw: unknown): string[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .map(
        (row: { event_id?: string; eventId?: string }) =>
          row?.event_id ?? row?.eventId,
      )
      .filter((id): id is string => typeof id === 'string');
  }
}
