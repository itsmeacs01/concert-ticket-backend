import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { BookingService } from './booking.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { ListBookingsQueryDto } from './dto/list-bookings-query.dto';

@Controller('bookings')
export class BookingController {
  constructor(private readonly bookingService: BookingService) { }

  @Post()
  create(
    @Body() createBookingDto: CreateBookingDto,
    @Headers('idempotency-key') idempotencyKey: string,
  ) {
    return this.bookingService.create(createBookingDto, idempotencyKey);
  }

  @Get()
  findByEmail(@Query() query: ListBookingsQueryDto) {
    return this.bookingService.findByEmail(query.email);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.bookingService.getById(id);
  }
}
