import { RedisService } from './redis.service';

function getRedisService(instance: any, propertyKey: string): RedisService {
  const redisService = Object.values(instance).find((value) => value instanceof RedisService) as
    | RedisService
    | undefined;
  if (!redisService) {
    throw new Error(
      `@CacheKey/@InvalidateCache on "${propertyKey}" requires the class to inject a RedisService instance.`,
    );
  }
  return redisService;
}

function serializeArg(arg: unknown): string {
  return typeof arg === 'object' && arg !== null ? JSON.stringify(arg) : String(arg);
}

export function CacheKey(prefix: string, ttl?: number) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const redisService = getRedisService(this, propertyKey);
      const key = `${prefix}:${args.map(serializeArg).join(':')}`;
      return redisService.wrap(key, () => originalMethod.apply(this, args), ttl);
    };

    return descriptor;
  };
}

export function InvalidateCache(prefix: string) {
  return function (target: any, propertyKey: string, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      const redisService = getRedisService(this, propertyKey);
      const result = await originalMethod.apply(this, args);
      await redisService.delByPattern(`${prefix}:*`);
      return result;
    };

    return descriptor;
  };
}
