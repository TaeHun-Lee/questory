import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { DateStringPipe } from '../common/date.pipe';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CompleteHabitDto, CreateHabitDto, UpdateHabitDto } from './dto';
import { HabitsService } from './habits.service';

@UseGuards(JwtAuthGuard)
@Controller('habits')
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  @Get()
  listHabits(@CurrentUser() user: AuthenticatedUser) {
    return this.habitsService.listHabits(user.userId);
  }

  @Post()
  createHabit(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateHabitDto) {
    return this.habitsService.createHabit(user.userId, dto);
  }

  @Get('today')
  listTodayHabits(
    @CurrentUser() user: AuthenticatedUser,
    @Query('date', DateStringPipe) date?: string,
  ) {
    return this.habitsService.listTodayHabits(user.userId, date);
  }

  @Patch(':habitId')
  updateHabit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('habitId') habitId: string,
    @Body() dto: UpdateHabitDto,
  ) {
    return this.habitsService.updateHabit(user.userId, habitId, dto);
  }

  @Delete(':habitId')
  @HttpCode(204)
  async archiveHabit(@CurrentUser() user: AuthenticatedUser, @Param('habitId') habitId: string) {
    await this.habitsService.archiveHabit(user.userId, habitId);
  }

  @Post(':habitId/complete')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  completeHabit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('habitId') habitId: string,
    @Body() dto: CompleteHabitDto,
  ) {
    return this.habitsService.completeHabit(user.userId, habitId, dto);
  }
}
