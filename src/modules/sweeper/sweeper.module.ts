import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HoldExpirySweeper } from './hold-expiry.sweeper';

@Module({
  imports: [ScheduleModule.forRoot()],
  providers: [HoldExpirySweeper],
})
export class SweeperModule {}
