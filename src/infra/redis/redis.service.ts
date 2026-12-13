import { Injectable, Inject, OnModuleInit } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { RedisClientType } from '@keyv/redis';
import { Logger } from '@nestjs/common';
import { CacheTTL } from './cache-keys';
import { REDIS_CLIENT, REDIS_CLIENT_READY } from './redis.constants';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);

  constructor(
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
    @Inject(REDIS_CLIENT) private readonly redisClient: RedisClientType,
  ) {}

  async onModuleInit() {
    try {
      await this.cache.set('connection-test', 'ok', CacheTTL.MEDIUM);
      const test = await this.cache.get('connection-test');
      if (test === 'ok') {
        this.logger.log('Redis connection established successfully');
      } else {
        this.logger.error('Redis connection test failed');
      }
    } catch (error) {
      this.logger.error('Failed to connect to Redis', error);
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.cache.get<T>(key);
      this.logger.debug(value ? `Cache hit for key: ${key}` : `Cache miss for key: ${key}`);
      return value ?? null;
    } catch (error) {
      this.logger.error(`Error getting cache for key: ${key}`, error);
      return null;
    }
  }

  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      await this.cache.set(key, value, ttl);
      this.logger.debug(`Cache set for key: ${key}`);
    } catch (error) {
      this.logger.error(`Error setting cache for key: ${key}`, error);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.cache.del(key);
      this.logger.debug(`Cache deleted for key: ${key}`);
    } catch (error) {
      this.logger.error(`Error deleting cache for key: ${key}`, error);
    }
  }

  async clear(): Promise<void> {
    await this.delByPattern('*');
    this.logger.debug('Cache cleared');
  }

  async wrap<T>(key: string, fn: () => Promise<T>, ttl?: number): Promise<T> {
    try {
      return await this.cache.wrap(key, fn, ttl);
    } catch (error) {
      this.logger.error(`Error wrapping cache for key: ${key}`, error);
      // If cache fails, execute the function anyway
      return await fn();
    }
  }

  async keys(pattern: string): Promise<string[]> {
    return this.scan(pattern);
  }

  async scan(pattern: string): Promise<string[]> {
    try {
      await (this.redisClient as any)[REDIS_CLIENT_READY];
      const keys: string[] = [];
      for await (const batch of this.redisClient.scanIterator({ MATCH: pattern, COUNT: 100 })) {
        keys.push(...batch);
      }
      return keys;
    } catch (error) {
      this.logger.error(`Error scanning keys for pattern: ${pattern}`, error);
      return [];
    }
  }

  async delByPattern(pattern: string): Promise<void> {
    try {
      const keys = await this.scan(pattern);
      if (keys.length === 0) return;
      await Promise.all(keys.map((key) => this.cache.del(key)));
      this.logger.debug(`Deleted ${keys.length} keys matching: ${pattern}`);
    } catch (error) {
      this.logger.error(`Error deleting keys for pattern: ${pattern}`, error);
    }
  }
}
