import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';

@Module({
  imports: [EventsModule],
  controllers: [FeedController],
  providers: [FeedService, JwtAuthGuard],
  exports: [FeedService],
})
export class FeedModule {}
