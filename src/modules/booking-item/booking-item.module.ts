import { Module } from '@nestjs/common';
import { BookingItemService } from './booking-item.service';
import { BookingItemController } from './booking-item.controller';

@Module({
  controllers: [BookingItemController],
  providers: [BookingItemService],
})
export class BookingItemModule {}
