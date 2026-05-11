import { BadRequestException, Injectable } from '@nestjs/common';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBlockDto, CreateReportDto } from './dto';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async createReport(userId: string, dto: CreateReportDto) {
    if (!dto.target_post_id && !dto.target_user_id) {
      throw new BadRequestException('Report requires a target_user_id or target_post_id.');
    }

    const report = await this.prisma.report.create({
      data: {
        reporterId: userId,
        targetUserId: dto.target_user_id,
        targetPostId: dto.target_post_id,
        reason: dto.reason,
        description: dto.description,
      },
    });

    await this.eventsService.log(userId, 'report_submitted', {
      report_id: report.id,
      reason: dto.reason,
      target_user_id: dto.target_user_id,
      target_post_id: dto.target_post_id,
    });

    return {
      id: report.id,
      reason: report.reason,
      status: report.status.toLowerCase(),
      created_at: report.createdAt.toISOString(),
    };
  }

  async blockUser(userId: string, dto: CreateBlockDto) {
    if (userId === dto.blocked_user_id) {
      throw new BadRequestException('Users cannot block themselves.');
    }

    await this.prisma.block.upsert({
      where: {
        blockerId_blockedUserId: {
          blockerId: userId,
          blockedUserId: dto.blocked_user_id,
        },
      },
      create: {
        blockerId: userId,
        blockedUserId: dto.blocked_user_id,
      },
      update: {},
    });

    await this.eventsService.log(userId, 'user_blocked', {
      blocked_user_id: dto.blocked_user_id,
    });

    return { blocked_user_id: dto.blocked_user_id };
  }
}
