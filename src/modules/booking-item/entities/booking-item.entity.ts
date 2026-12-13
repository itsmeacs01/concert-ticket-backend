import { Check, Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared';
import { Booking } from '../../booking/entities/booking.entity';
import { TicketTier } from '../../ticket-tier/entities/ticket-tier.entity';

@Entity({ name: 'booking_items' })
@Index('UQ_booking_items_booking_tier', ['bookingId', 'tierId'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Check(
  'CHK_booking_items_nonneg',
  '"quantity" >= 0 AND "unit_price_cents" >= 0 AND "subtotal_cents" >= 0',
)
export class BookingItem extends BaseEntity {
  @Column({ name: 'booking_id', type: 'uuid' })
  bookingId!: string;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @Column({ name: 'tier_id', type: 'uuid' })
  tierId!: string;

  @ManyToOne(() => Booking, (booking) => booking.items, { onDelete: 'CASCADE' })
  @JoinColumn([
    { name: 'booking_id', referencedColumnName: 'id' },
    { name: 'event_id', referencedColumnName: 'eventId' },
  ])
  booking!: Booking;

  // Composite FK (tier_id, event_id) -> ticket_tiers(id, event_id).
  @ManyToOne(() => TicketTier, (tier) => tier.bookingItems, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    { name: 'tier_id', referencedColumnName: 'id' },
    { name: 'event_id', referencedColumnName: 'eventId' },
  ])
  tier!: TicketTier;

  @Column({ type: 'int' })
  quantity!: number;

  @Column({ name: 'unit_price_cents', type: 'int' })
  unitPriceCents!: number;

  @Column({ name: 'subtotal_cents', type: 'int' })
  subtotalCents!: number;
}
