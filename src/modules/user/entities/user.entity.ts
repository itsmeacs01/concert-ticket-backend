import { Column, Entity, Index, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared';
import { Booking } from '../../booking/entities/booking.entity';

@Entity({ name: 'users' })
export class User extends BaseEntity {
  @Index('UQ_users_email', {
    unique: true,
    where: '"deleted_at" IS NULL',
  })
  @Column({ type: 'citext' })
  email!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 255 })
  fullName!: string;

  @Column({ name: 'country_code', type: 'char', length: 2 })
  countryCode!: string;

  @Column({ type: 'varchar', length: 255, nullable: true, select: false })
  otp?: string | null;

  @Column({ name: 'otp_expires_at', type: 'timestamptz', nullable: true })
  otpExpiresAt?: Date | null;

  @OneToMany(() => Booking, (booking) => booking.user)
  bookings!: Booking[];
}
