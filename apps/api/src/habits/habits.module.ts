import { Module } from '@nestjs/common';
import { ClassesModule } from '../classes/classes.module';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { FeedModule } from '../feed/feed.module';
import { GrowthModule } from '../growth/growth.module';
import { QuestsModule } from '../quests/quests.module';
import { HabitsController } from './habits.controller';
import { HabitsService } from './habits.service';

@Module({
  imports: [ClassesModule, EventsModule, FeedModule, GrowthModule, QuestsModule],
  controllers: [HabitsController],
  providers: [HabitsService, JwtAuthGuard],
})
export class HabitsModule {}
