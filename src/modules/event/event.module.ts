import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventService } from './event.service';
import { EventController } from './event.controller';
import { Event } from './entities/event.entity';
import { TicketTier } from '../ticket-tier/entities/ticket-tier.entity';
import { Ticket } from '../ticket/entities/ticket.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Event, TicketTier, Ticket])],
  controllers: [EventController],
  providers: [EventService],
})
export class EventModule {}
