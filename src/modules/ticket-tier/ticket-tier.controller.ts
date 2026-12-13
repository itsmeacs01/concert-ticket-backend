import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { TicketTierService } from './ticket-tier.service';
import { CreateTicketTierDto } from './dto/create-ticket-tier.dto';
import { UpdateTicketTierDto } from './dto/update-ticket-tier.dto';

@Controller('ticket-tier')
export class TicketTierController {
  constructor(private readonly ticketTierService: TicketTierService) {}

  @Post()
  create(@Body() createTicketTierDto: CreateTicketTierDto) {
    return this.ticketTierService.create(createTicketTierDto);
  }

  @Get()
  findAll() {
    return this.ticketTierService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.ticketTierService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateTicketTierDto: UpdateTicketTierDto) {
    return this.ticketTierService.update(+id, updateTicketTierDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.ticketTierService.remove(+id);
  }
}
