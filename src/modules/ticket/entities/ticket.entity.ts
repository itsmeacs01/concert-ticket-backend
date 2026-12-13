import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  VersionColumn,
} from 'typeorm';
import { BaseEntity } from '../../../shared';
import { Event } from '../../event/entities/event.entity';
import { TicketTier } from '../../ticket-tier/entities/ticket-tier.entity';
import { Booking } from '../../booking/entities/booking.entity';

export enum TicketStatus {
  AVAILABLE = 'AVAILABLE',
  HELD = 'HELD',
  BOOKED = 'BOOKED',
}

@Entity({ name: 'tickets' })
@Index('UQ_tickets_seat', ['eventId', 'seatSection', 'seatRow', 'seatNumber'], {
  unique: true,
  where:
    '"deleted_at" IS NULL AND "seat_section" IS NOT NULL AND "seat_row" IS NOT NULL AND "seat_number" IS NOT NULL',
})
@Index('IDX_tickets_tier_status', ['tierId', 'status'])
@Check('CHK_tickets_price_nonneg', '"price_cents" >= 0')
export class Ticket extends BaseEntity {
  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @ManyToOne(() => Event, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: Event;

  @Column({ name: 'tier_id', type: 'uuid' })
  tierId!: string;

  @ManyToOne(() => TicketTier, (tier) => tier.tickets, { onDelete: 'CASCADE' })
  @JoinColumn([
    { name: 'tier_id', referencedColumnName: 'id' },
    { name: 'event_id', referencedColumnName: 'eventId' },
  ])
  tier!: TicketTier;

  @Index('IDX_tickets_status')
  @Column({ type: 'enum', enum: TicketStatus, default: TicketStatus.AVAILABLE })
  status!: TicketStatus;

  @Column({ name: 'booking_id', type: 'uuid', nullable: true })
  bookingId?: string | null;

  @ManyToOne(() => Booking, (booking) => booking.tickets, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'booking_id' })
  booking?: Booking | null;

  @Column({ name: 'seat_section', type: 'varchar', length: 64, nullable: true })
  seatSection?: string | null;

  @Column({ name: 'seat_row', type: 'varchar', length: 64, nullable: true })
  seatRow?: string | null;

  @Column({ name: 'seat_number', type: 'varchar', length: 64, nullable: true })
  seatNumber?: string | null;

  @Column({ name: 'price_cents', type: 'int' })
  priceCents!: number;

  @Column({ name: 'held_until', type: 'timestamptz', nullable: true })
  heldUntil?: Date | null;

  @VersionColumn()
  version!: number;
}
