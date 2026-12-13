import { Logger, Module, OnApplicationBootstrap } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { entities } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: (configService: ConfigService) => {
        const nodeEnv = configService.get('NODE_ENV');
        const isDevelopment = nodeEnv === 'development';
        return {
          type: 'postgres',
          host: configService.getOrThrow('POSTGRES_HOST'),
          port: configService.getOrThrow('POSTGRES_PORT'),
          username: configService.getOrThrow('POSTGRES_USER'),
          password: configService.getOrThrow('POSTGRES_PASSWORD'),
          database: configService.getOrThrow('POSTGRES_DB'),
          entities,
          logging: true,
          synchronize: !!isDevelopment,
          migrations: [__dirname + '/migrations/*{.ts,.js}'],
          migrationsRun: true,
          migrationsTransactionMode: 'each',
        };
      },
      inject: [ConfigService],
    }),
  ],
})
export class DatabaseModule implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseModule.name);

  constructor(private readonly dataSource: DataSource) { }

  onApplicationBootstrap() {
    if (this.dataSource.isInitialized) {
      this.logger.log(
        `Database connected: ${this.dataSource.options.database}`,
      );
    } else {
      this.logger.error('Database failed to initialize');
    }
  }
}
