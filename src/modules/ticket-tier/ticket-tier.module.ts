import { Module } from '@nestjs/common';
import { TicketTierService } from './ticket-tier.service';
import { TicketTierController } from './ticket-tier.controller';

@Module({
  controllers: [TicketTierController],
  providers: [TicketTierService],
})
export class TicketTierModule {}
