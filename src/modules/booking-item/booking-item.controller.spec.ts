import { Test, TestingModule } from '@nestjs/testing';
import { BookingItemController } from './booking-item.controller';
import { BookingItemService } from './booking-item.service';

describe('BookingItemController', () => {
  let controller: BookingItemController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BookingItemController],
      providers: [BookingItemService],
    }).compile();

    controller = module.get<BookingItemController>(BookingItemController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
