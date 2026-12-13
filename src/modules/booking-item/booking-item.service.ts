import { Injectable } from '@nestjs/common';
import { CreateBookingItemDto } from './dto/create-booking-item.dto';
import { UpdateBookingItemDto } from './dto/update-booking-item.dto';

@Injectable()
export class BookingItemService {
  create(createBookingItemDto: CreateBookingItemDto) {
    return 'This action adds a new bookingItem';
  }

  findAll() {
    return `This action returns all bookingItem`;
  }

  findOne(id: number) {
    return `This action returns a #${id} bookingItem`;
  }

  update(id: number, updateBookingItemDto: UpdateBookingItemDto) {
    return `This action updates a #${id} bookingItem`;
  }

  remove(id: number) {
    return `This action removes a #${id} bookingItem`;
  }
}
