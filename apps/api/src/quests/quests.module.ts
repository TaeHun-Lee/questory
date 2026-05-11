import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { GrowthModule } from '../growth/growth.module';
import { QuestsController } from './quests.controller';
import { QuestsService } from './quests.service';

@Module({
  imports: [EventsModule, GrowthModule],
  controllers: [QuestsController],
  providers: [QuestsService, JwtAuthGuard],
  exports: [QuestsService],
})
export class QuestsModule {}
