import { Module, Global, Logger } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { createKeyv, createClient } from '@keyv/redis';
import { RedisService } from './redis.service';
import { REDIS_CLIENT, REDIS_CLIENT_READY } from './redis.constants';

const SECONDS_TO_MS = 1000;

function getRedisConnectionOptions(configService: ConfigService) {
  return {
    socket: {
      host: configService.get<string>('REDIS_HOST', 'localhost'),
      port: Number(configService.get('REDIS_PORT', 6379)),
    },
    password: configService.get<string>('REDIS_PASSWORD') || undefined,
  };
}

@Global()
@Module({
  imports: [
    CacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');
        const options = getRedisConnectionOptions(configService);
        const ttlSeconds = Number(configService.get('REDIS_TTL', 3600));

        logger.log(`Connecting to Redis at ${options.socket.host}:${options.socket.port}`);

        return {
          stores: [createKeyv(options)],
          ttl: ttlSeconds * SECONDS_TO_MS,
        };
      },
      inject: [ConfigService],
    }),
  ],
  providers: [
    RedisService,
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');
        const client = createClient(getRedisConnectionOptions(configService));
        let hasLoggedDisconnect = false;
        client.on('error', (error) => {
          if (hasLoggedDisconnect) return;
          hasLoggedDisconnect = true;
          logger.error('Redis scan client error', error?.stack);
        });
        client.on('ready', () => {
          hasLoggedDisconnect = false;
        });

        (client as any)[REDIS_CLIENT_READY] = client
          .connect()
          .catch((error) => logger.error('Failed to connect Redis scan client', error?.stack));
        return client;
      },
      inject: [ConfigService],
    },
  ],
  exports: [CacheModule, RedisService],
})
export class RedisModule {}
