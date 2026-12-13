import { Check, Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared';
import { Event } from '../../event/entities/event.entity';
import { Ticket } from '../../ticket/entities/ticket.entity';
import { BookingItem } from '../../booking-item/entities/booking-item.entity';

@Entity({ name: 'ticket_tiers' })
@Index('UQ_ticket_tiers_event_code', ['eventId', 'code'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})

@Index('UQ_ticket_tiers_event_id', ['eventId', 'id'], { unique: true })
@Check('CHK_ticket_tiers_price_nonneg', '"price_cents" >= 0')
@Check('CHK_ticket_tiers_max_per_booking', '"max_per_booking" >= 1')
@Check('CHK_ticket_tiers_capacity', '"capacity" IS NULL OR "capacity" >= 0')
export class TicketTier extends BaseEntity {
  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @ManyToOne(() => Event, (event) => event.ticketTiers, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'event_id' })
  event!: Event;

  @Column({ type: 'varchar', length: 64 })
  code!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  @Column({ name: 'price_cents', type: 'int' })
  priceCents!: number;

  @Column({ type: 'char', length: 3 })
  currency!: string;

  @Column({ name: 'max_per_booking', type: 'int', default: 10 })
  maxPerBooking!: number;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder!: number;

  @Column({ type: 'int', nullable: true })
  capacity?: number | null;

  @Column({ name: 'sale_starts_at', type: 'timestamptz', nullable: true })
  saleStartsAt?: Date | null;

  @Column({ name: 'sale_ends_at', type: 'timestamptz', nullable: true })
  saleEndsAt?: Date | null;

  @OneToMany(() => Ticket, (ticket) => ticket.tier)
  tickets!: Ticket[];

  @OneToMany(() => BookingItem, (item) => item.tier)
  bookingItems!: BookingItem[];
}
