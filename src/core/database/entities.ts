import { User } from '../../modules/user/entities/user.entity';
import { Event } from '../../modules/event/entities/event.entity';
import { TicketTier } from '../../modules/ticket-tier/entities/ticket-tier.entity';
import { Ticket } from '../../modules/ticket/entities/ticket.entity';
import { Booking } from '../../modules/booking/entities/booking.entity';
import { BookingItem } from '../../modules/booking-item/entities/booking-item.entity';

export const entities = [
  User,
  Event,
  TicketTier,
  Ticket,
  Booking,
  BookingItem,
];
