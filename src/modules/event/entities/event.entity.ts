import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared';
import { TicketTier } from '../../ticket-tier/entities/ticket-tier.entity';
import { Booking } from '../../booking/entities/booking.entity';

export enum EventStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  CANCELLED = 'CANCELLED',
}

@Entity({ name: 'events' })
export class Event extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Index('UQ_events_slug', { unique: true })
  @Column({ type: 'varchar', length: 280 })
  slug!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ name: 'image_url', type: 'varchar', length: 2048, nullable: true })
  imageUrl?: string | null;

  @Column({ name: 'venue_name', type: 'varchar', length: 255 })
  venueName!: string;

  @Column({ name: 'venue_address', type: 'varchar', length: 512 })
  venueAddress!: string;

  @Column({ type: 'double precision', nullable: true })
  latitude?: number | null;

  @Column({ type: 'double precision', nullable: true })
  longitude?: number | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt!: Date;

  @Column({ name: 'boking_starts_at', type: 'timestamptz' })
  bookingStartsAt!: Date;

  @Column({ name: 'booking_ends_at', type: 'timestamptz' })
  bookingEndsAt!: Date;

  // IANA timezone name, e.g. "America/New_York".
  @Column({ type: 'varchar', length: 64 })
  timezone!: string;

  @Column({ type: 'enum', enum: EventStatus, default: EventStatus.DRAFT })
  status!: EventStatus;

  @OneToMany(() => TicketTier, (tier) => tier.event)
  ticketTiers!: TicketTier[];

  @OneToMany(() => Booking, (booking) => booking.event)
  bookings!: Booking[];
}
