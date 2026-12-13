import { Test, TestingModule } from '@nestjs/testing';
import { TicketTierController } from './ticket-tier.controller';
import { TicketTierService } from './ticket-tier.service';

describe('TicketTierController', () => {
  let controller: TicketTierController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TicketTierController],
      providers: [TicketTierService],
    }).compile();

    controller = module.get<TicketTierController>(TicketTierController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
