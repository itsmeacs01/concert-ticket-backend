import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService, HealthReport } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  const healthReport: HealthReport = {
    status: 'ok',
    db: 'up',
    redis: 'up',
    timestamp: new Date().toISOString(),
  };

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        {
          provide: AppService,
          useValue: { getHealth: () => Promise.resolve(healthReport) },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('health', () => {
    it('returns the health report', async () => {
      await expect(appController.getHealth()).resolves.toEqual(healthReport);
    });
  });
});
