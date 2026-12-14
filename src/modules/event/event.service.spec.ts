import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventService } from './event.service';
import { RedisService } from '../../infra/redis';
import { Event } from './entities/event.entity';
import { TicketTier } from '../ticket-tier/entities/ticket-tier.entity';
import { Ticket } from '../ticket/entities/ticket.entity';

describe('EventService', () => {
  let service: EventService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventService,
        { provide: getRepositoryToken(Event), useValue: {} },
        { provide: getRepositoryToken(TicketTier), useValue: {} },
        { provide: getRepositoryToken(Ticket), useValue: {} },
        { provide: RedisService, useValue: {} },
      ],
    }).compile();

    service = module.get<EventService>(EventService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
