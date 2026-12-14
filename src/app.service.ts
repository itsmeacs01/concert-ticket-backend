import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RedisService } from './infra/redis';

type DependencyStatus = 'up' | 'down';

export interface HealthReport {
  status: 'ok' | 'degraded';
  db: DependencyStatus;
  redis: DependencyStatus;
  timestamp: string;
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly redisService: RedisService,
  ) {}

  async getHealth(): Promise<HealthReport> {
    const [db, redis] = await Promise.all([this.pingDb(), this.pingRedis()]);
    return {
      status: db === 'up' && redis === 'up' ? 'ok' : 'degraded',
      db,
      redis,
      timestamp: new Date().toISOString(),
    };
  }

  private async pingDb(): Promise<DependencyStatus> {
    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch (error) {
      this.logger.error('Database health check failed', error);
      return 'down';
    }
  }

  private async pingRedis(): Promise<DependencyStatus> {
    try {
      const token = `health:${Date.now()}`;
      await this.redisService.set(token, 'ok', 1_000);
      const value = await this.redisService.get<string>(token);
      return value === 'ok' ? 'up' : 'down';
    } catch (error) {
      this.logger.error('Redis health check failed', error);
      return 'down';
    }
  }
}
