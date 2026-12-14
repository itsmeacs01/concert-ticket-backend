import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './core/database/database.module';
import { RedisModule } from './infra/redis';
import { UserModule } from './modules/user/user.module';
import { EventModule } from './modules/event/event.module';
import { TicketTierModule } from './modules/ticket-tier/ticket-tier.module';
import { TicketModule } from './modules/ticket/ticket.module';
import { BookingModule } from './modules/booking/booking.module';
import { BookingItemModule } from './modules/booking-item/booking-item.module';
import { SweeperModule } from './modules/sweeper/sweeper.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    RedisModule,
    UserModule,
    EventModule,
    TicketTierModule,
    TicketModule,
    BookingModule,
    BookingItemModule,
    SweeperModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
