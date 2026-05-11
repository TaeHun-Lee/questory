import { Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { QuestsService } from './quests.service';

@UseGuards(JwtAuthGuard)
@Controller('quests')
export class QuestsController {
  constructor(private readonly questsService: QuestsService) {}

  @Get()
  listQuests(@CurrentUser() user: AuthenticatedUser) {
    return this.questsService.listQuests(user.userId);
  }

  @Post(':questId/claim')
  @HttpCode(200)
  claimReward(@CurrentUser() user: AuthenticatedUser, @Param('questId') questId: string) {
    return this.questsService.claimReward(user.userId, questId);
  }
}
