import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { GrowthController } from './growth.controller';
import { GrowthService } from './growth.service';

@Module({
  imports: [EventsModule],
  controllers: [GrowthController],
  providers: [GrowthService, JwtAuthGuard],
  exports: [GrowthService],
})
export class GrowthModule {}
