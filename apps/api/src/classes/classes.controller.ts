import { Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { ClassesService } from './classes.service';

@UseGuards(JwtAuthGuard)
@Controller('classes')
export class ClassesController {
  constructor(private readonly classesService: ClassesService) {}

  @Get()
  listClasses(@CurrentUser() user: AuthenticatedUser) {
    return this.classesService.listClasses(user.userId);
  }

  @Post(':classId/select')
  @HttpCode(200)
  selectClass(@CurrentUser() user: AuthenticatedUser, @Param('classId') classId: string) {
    return this.classesService.selectClass(user.userId, classId);
  }
}
