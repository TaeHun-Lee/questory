import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ClassDefinition, Profile, User, UserGrowth } from '@prisma/client';
import {
  calculateStatLevel,
  requiredTotalExpForLevel,
  STAT_TYPES,
  StatType,
  assertValidTimezone,
} from '@questory/shared';
import { fromPrismaVisibility, toPrismaVisibility } from '../common/prisma-enum';
import { EventsService } from '../events/events.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto';

type UserWithProfile = User & {
  profile: (Profile & { activeClass: ClassDefinition | null }) | null;
  growth: UserGrowth | null;
};

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventsService: EventsService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: {
        profile: { include: { activeClass: true } },
        growth: true,
      },
    });

    if (!user || !user.profile || !user.growth) {
      throw new NotFoundException('User not found.');
    }

    return {
      user: this.toUserSummary(user),
      profile: this.toProfile(user.profile),
      growth: this.toGrowthSummary(user.growth),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const current = dto.timezone
      ? await this.prisma.profile.findUnique({
          where: { userId },
          select: { timezone: true },
        })
      : null;

    if (dto.timezone) {
      try {
        assertValidTimezone(dto.timezone);
      } catch {
        throw new BadRequestException('timezone must be a valid IANA timezone.');
      }
    }

    const profile = await this.prisma.profile.update({
      where: { userId },
      data: {
        nickname: dto.nickname,
        avatarSeed: dto.avatar_seed,
        defaultVisibility: dto.default_visibility
          ? toPrismaVisibility(dto.default_visibility)
          : undefined,
        timezone: dto.timezone,
      },
    });

    if (dto.timezone && current?.timezone !== dto.timezone) {
      await this.eventsService.log(userId, 'timezone_changed', {
        from: current?.timezone ?? null,
        to: dto.timezone,
      });
    }

    return this.toProfile(profile);
  }

  async requestAccountDeletion(userId: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.user.updateMany({
        where: { id: userId, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      await this.eventsService.log(userId, 'account_deletion_requested', {}, tx);
    });
  }

  toUserSummary(user: UserWithProfile) {
    return {
      id: user.id,
      email: user.email,
      nickname: user.profile?.nickname ?? '',
      avatar_seed: user.profile?.avatarSeed ?? 'default',
      level: user.growth?.level ?? 1,
      active_class_key: user.profile?.activeClass?.classKey ?? null,
    };
  }

  toProfile(profile: Profile) {
    return {
      nickname: profile.nickname,
      avatar_seed: profile.avatarSeed,
      default_visibility: fromPrismaVisibility(profile.defaultVisibility),
      timezone: profile.timezone,
    };
  }

  toGrowthSummary(growth: UserGrowth) {
    const stats = Object.fromEntries(
      STAT_TYPES.map((stat) => {
        const exp = this.getStatExp(growth, stat);
        return [stat, { exp, level: calculateStatLevel(exp) }];
      }),
    );

    return {
      level: growth.level,
      total_exp: growth.totalExp,
      next_level_exp: requiredTotalExpForLevel(growth.level + 1),
      exp_to_next_level: Math.max(0, requiredTotalExpForLevel(growth.level + 1) - growth.totalExp),
      stats,
      gold: growth.gold,
    };
  }

  getStatExp(growth: UserGrowth, stat: StatType): number {
    const field = `${stat.toLowerCase()}Exp` as keyof UserGrowth;
    return growth[field] as number;
  }
}
