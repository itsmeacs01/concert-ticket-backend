import { Controller, Get, Param } from '@nestjs/common';
import { EventService } from './event.service';

@Controller('events')
export class EventController {
  constructor(private readonly eventService: EventService) {}

  @Get()
  findAll() {
    return this.eventService.findAll();
  }

  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.eventService.findBySlug(slug);
  }

  @Get(':slug/availability')
  getAvailability(@Param('slug') slug: string) {
    return this.eventService.getAvailabilityBySlug(slug);
  }
}
