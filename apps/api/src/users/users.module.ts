import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [EventsModule],
  controllers: [UsersController],
  providers: [UsersService, JwtAuthGuard],
  exports: [UsersService],
})
export class UsersModule {}
