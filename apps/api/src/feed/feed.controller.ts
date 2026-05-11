import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { CreateReactionDto } from './dto';
import { FeedService } from './feed.service';

@UseGuards(JwtAuthGuard)
@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  listFeed(
    @CurrentUser() user: AuthenticatedUser,
    @Query('scope') scope?: 'public' | 'friends' | 'party' | 'mine',
  ) {
    return this.feedService.listFeed(user.userId, scope);
  }

  @Post(':postId/reactions')
  createReaction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('postId') postId: string,
    @Body() dto: CreateReactionDto,
  ) {
    return this.feedService.createReaction(user.userId, postId, dto);
  }
}
