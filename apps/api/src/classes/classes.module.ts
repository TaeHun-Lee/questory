import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { EventsModule } from '../events/events.module';
import { GrowthModule } from '../growth/growth.module';
import { ClassesController } from './classes.controller';
import { ClassesService } from './classes.service';

@Module({
  imports: [EventsModule, GrowthModule],
  controllers: [ClassesController],
  providers: [ClassesService, JwtAuthGuard],
  exports: [ClassesService],
})
export class ClassesModule {}
