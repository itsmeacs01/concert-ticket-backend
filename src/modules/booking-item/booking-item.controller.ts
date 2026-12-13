import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { BookingItemService } from './booking-item.service';
import { CreateBookingItemDto } from './dto/create-booking-item.dto';
import { UpdateBookingItemDto } from './dto/update-booking-item.dto';

@Controller('booking-item')
export class BookingItemController {
  constructor(private readonly bookingItemService: BookingItemService) {}

  @Post()
  create(@Body() createBookingItemDto: CreateBookingItemDto) {
    return this.bookingItemService.create(createBookingItemDto);
  }

  @Get()
  findAll() {
    return this.bookingItemService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.bookingItemService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateBookingItemDto: UpdateBookingItemDto) {
    return this.bookingItemService.update(+id, updateBookingItemDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.bookingItemService.remove(+id);
  }
}
