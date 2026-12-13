import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseEntity } from '../../../shared';
import { User } from '../../user/entities/user.entity';
import { Event } from '../../event/entities/event.entity';
import { BookingItem } from '../../booking-item/entities/booking-item.entity';
import { Ticket } from '../../ticket/entities/ticket.entity';

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
}

@Entity({ name: 'bookings' })
@Index('UQ_bookings_user_idempotency', ['userId', 'idempotencyKey'], {
  unique: true,
  where: '"deleted_at" IS NULL',
})
@Index('UQ_bookings_id_event', ['id', 'eventId'], { unique: true })
@Index('IDX_bookings_event_status', ['eventId', 'status'])
@Index('IDX_bookings_expires_at', ['expiresAt'])
@Check('CHK_bookings_total_nonneg', '"total_cents" >= 0')
export class Booking extends BaseEntity {
  @Column({ name: 'user_id', type: 'uuid' })
  userId!: string;

  @ManyToOne(() => User, (user) => user.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'event_id', type: 'uuid' })
  eventId!: string;

  @ManyToOne(() => Event, (event) => event.bookings, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'event_id' })
  event!: Event;

  @Column({ type: 'char', length: 3 })
  currency!: string;

  @Column({ type: 'enum', enum: BookingStatus, default: BookingStatus.PENDING })
  status!: BookingStatus;

  @Column({ name: 'total_cents', type: 'int', default: 0 })
  totalCents!: number;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 255 })
  idempotencyKey!: string;

  @Column({ name: 'request_hash', type: 'varchar', length: 128, nullable: true })
  requestHash?: string | null;

  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  paymentStatus!: PaymentStatus;

  @Column({ name: 'payment_ref', type: 'varchar', length: 255, nullable: true })
  paymentRef?: string | null;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt?: Date | null;

  @OneToMany(() => BookingItem, (item) => item.booking)
  items!: BookingItem[];

  @OneToMany(() => Ticket, (ticket) => ticket.booking)
  tickets!: Ticket[];
}
