import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { FeedEventType, Habit, Prisma, VisibilityType } from '@prisma/client';
import { fromPrismaFeedEventType, fromPrismaVisibility } from '../common/prisma-enum';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReactionDto } from './dto';

type Db = PrismaService | Prisma.TransactionClient;
type FeedScope = 'public' | 'friends' | 'party' | 'mine';

@Injectable()
export class FeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async createHabitCompletionPost(userId: string, habit: Habit, habitLogId: string, db: Db) {
    const profile = await db.profile.findUnique({
      where: { userId },
      select: { nickname: true },
    });

    return db.feedPost.create({
      data: {
        userId,
        eventType: FeedEventType.HABIT_COMPLETED,
        visibility: habit.visibility,
        message: `${profile?.nickname ?? '사용자'}님이 "${habit.title}" 습관을 완료했습니다.`,
        sourceType: 'habit_log',
        sourceId: habitLogId,
      },
    });
  }

  async createLevelUpPost(userId: string, level: number, sourceId: string, db: Db) {
    return this.createGrowthPost(
      userId,
      FeedEventType.LEVEL_UP,
      `레벨 ${level}에 도달했어요.`,
      'habit_log',
      sourceId,
      db,
    );
  }

  async createClassUnlockedPost(
    userId: string,
    classId: string,
    className: string,
    sourceId: string,
    db: Db,
  ) {
    return this.createGrowthPost(
      userId,
      FeedEventType.CLASS_UNLOCKED,
      `${className} 클래스를 해금했어요.`,
      'class_definition',
      classId || sourceId,
      db,
    );
  }

  async createQuestCompletedPost(
    userId: string,
    questId: string,
    questTitle: string,
    sourceId: string,
    db: Db,
  ) {
    return this.createGrowthPost(
      userId,
      FeedEventType.QUEST_COMPLETED,
      `"${questTitle}" 퀘스트를 완료했어요.`,
      'quest',
      questId || sourceId,
      db,
    );
  }

  async listFeed(userId: string, scope: FeedScope = 'public') {
    const blockedUserIds = await this.getBlockedEitherWayUserIds(userId, this.prisma);
    const visibilityWhere = this.visibilityWhere(userId, scope);

    const posts = await this.prisma.feedPost.findMany({
      where: {
        deletedAt: null,
        userId: { notIn: blockedUserIds },
        ...visibilityWhere,
      },
      include: {
        user: { include: { profile: true } },
        reactions: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    await this.eventsService.log(userId, 'feed_viewed', { scope });
    return { items: posts.map((post) => this.toFeedPost(post)) };
  }

  async createReaction(userId: string, postId: string, dto: CreateReactionDto) {
    const post = await this.prisma.feedPost.findUnique({
      where: { id: postId },
      select: { id: true, userId: true, visibility: true, deletedAt: true },
    });
    if (!post || post.deletedAt) throw new NotFoundException('Feed post not found.');

    const blockedUserIds = await this.getBlockedEitherWayUserIds(userId, this.prisma);
    if (blockedUserIds.includes(post.userId) || !this.canViewPost(userId, post.userId, post.visibility)) {
      throw new ForbiddenException('Feed post is not visible.');
    }

    try {
      const reaction = await this.prisma.reaction.create({
        data: {
          userId,
          postId,
          reactionType: dto.reaction_type,
        },
      });

      await this.eventsService.log(userId, 'reaction_created', {
        post_id: postId,
        reaction_type: dto.reaction_type,
      });

      return {
        id: reaction.id,
        post_id: reaction.postId,
        reaction_type: reaction.reactionType,
        created_at: reaction.createdAt.toISOString(),
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Reaction already exists.');
      }
      throw error;
    }
  }

  private async createGrowthPost(
    userId: string,
    eventType: FeedEventType,
    message: string,
    sourceType: string,
    sourceId: string,
    db: Db,
  ) {
    const visibility = await this.getSafeDefaultFeedVisibility(userId, db);
    return db.feedPost.create({
      data: {
        userId,
        eventType,
        visibility,
        message,
        sourceType,
        sourceId,
      },
    });
  }

  private async getBlockedEitherWayUserIds(userId: string, db: Db): Promise<string[]> {
    const blocks = await db.block.findMany({
      where: {
        OR: [{ blockerId: userId }, { blockedUserId: userId }],
      },
      select: { blockerId: true, blockedUserId: true },
    });

    return [
      ...new Set(
        blocks.map((block) =>
          block.blockerId === userId ? block.blockedUserId : block.blockerId,
        ),
      ),
    ];
  }

  private async getSafeDefaultFeedVisibility(userId: string, db: Db) {
    const profile = await db.profile.findUnique({
      where: { userId },
      select: { defaultVisibility: true },
    });

    if (profile?.defaultVisibility === VisibilityType.PARTY_ONLY) {
      return VisibilityType.PARTY_ONLY;
    }
    return VisibilityType.PRIVATE;
  }

  private visibilityWhere(userId: string, scope: FeedScope): Prisma.FeedPostWhereInput {
    if (scope === 'mine') {
      return { userId };
    }
    if (scope === 'party') {
      return {
        OR: [
          { visibility: VisibilityType.PUBLIC },
          { userId, visibility: VisibilityType.PARTY_ONLY },
        ],
      };
    }
    if (scope === 'friends') {
      return {
        OR: [{ visibility: VisibilityType.PUBLIC }, { userId, visibility: VisibilityType.FRIENDS }],
      };
    }
    return { visibility: VisibilityType.PUBLIC };
  }

  private canViewPost(userId: string, postOwnerId: string, visibility: VisibilityType) {
    if (userId === postOwnerId) return true;
    return visibility === VisibilityType.PUBLIC;
  }

  private toFeedPost(post: Prisma.FeedPostGetPayload<{
    include: { user: { include: { profile: true } }; reactions: true };
  }>) {
    const reactionCounts = post.reactions.reduce<Record<string, number>>((counts, reaction) => {
      counts[reaction.reactionType] = (counts[reaction.reactionType] ?? 0) + 1;
      return counts;
    }, {});

    return {
      id: post.id,
      user: {
        id: post.userId,
        nickname: post.user.profile?.nickname ?? '',
        avatar_seed: post.user.profile?.avatarSeed ?? 'default',
      },
      event_type: fromPrismaFeedEventType(post.eventType),
      message: post.message,
      visibility: fromPrismaVisibility(post.visibility),
      created_at: post.createdAt.toISOString(),
      reaction_counts: reactionCounts,
    };
  }
}
