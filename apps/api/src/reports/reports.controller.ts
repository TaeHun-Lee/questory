import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CreateBlockDto, CreateReportDto } from './dto';
import { ReportsService } from './reports.service';

@UseGuards(JwtAuthGuard)
@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('reports')
  createReport(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateReportDto) {
    return this.reportsService.createReport(user.userId, dto);
  }

  @Post('blocks')
  blockUser(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateBlockDto) {
    return this.reportsService.blockUser(user.userId, dto);
  }
}
