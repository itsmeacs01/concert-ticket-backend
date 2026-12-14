import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BookingService } from './booking.service';
import { BookingController } from './booking.controller';
import { PaymentService } from './payment.service';
import { Booking } from './entities/booking.entity';
import { BookingItem } from '../booking-item/entities/booking-item.entity';
import { Ticket } from '../ticket/entities/ticket.entity';
import { Event } from '../event/entities/event.entity';
import { TicketTier } from '../ticket-tier/entities/ticket-tier.entity';
import { User } from '../user/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Booking,
      BookingItem,
      Ticket,
      Event,
      TicketTier,
    ]),
  ],
  controllers: [BookingController],
  providers: [BookingService, PaymentService],
})
export class BookingModule {}
