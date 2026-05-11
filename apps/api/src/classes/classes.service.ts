import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ClassDefinition, Prisma, UserGrowth } from '@prisma/client';
import { getUnlockedClassKeys, STAT_TYPES, StatType } from '@questory/shared';
import { EventsService } from '../events/events.service';
import { GrowthService } from '../growth/growth.service';
import { PrismaService } from '../prisma/prisma.service';

type Db = PrismaService | Prisma.TransactionClient;
type ClassRequirements = Partial<Record<StatType, number>>;

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly growthService: GrowthService,
    private readonly eventsService: EventsService,
  ) {}

  async listClasses(userId: string) {
    const items = await this.getClassStates(userId, this.prisma);
    return { items };
  }

  async selectClass(userId: string, classId: string) {
    return this.prisma.$transaction(async (tx) => {
      const classDefinition = await tx.classDefinition.findUnique({ where: { id: classId } });
      if (!classDefinition) throw new NotFoundException('Class not found.');

      const unlock = await tx.userClassUnlock.findUnique({
        where: { userId_classId: { userId, classId } },
      });
      if (!unlock) throw new ForbiddenException('Class is locked.');

      await tx.userClassUnlock.updateMany({
        where: { userId },
        data: { selectedAt: null },
      });
      await tx.userClassUnlock.update({
        where: { userId_classId: { userId, classId } },
        data: { selectedAt: new Date() },
      });
      await tx.profile.update({
        where: { userId },
        data: { activeClassId: classId },
      });
      await this.eventsService.log(userId, 'class_selected', {
        class_id: classId,
        class_key: classDefinition.classKey,
      }, tx);

      return this.toClassState(classDefinition, true, true);
    });
  }

  async recalculateUnlocks(userId: string, growth: UserGrowth, db: Db) {
    const statLevels = this.growthService.toStatLevelMap(growth);
    const unlockedKeys = getUnlockedClassKeys(statLevels);
    if (unlockedKeys.length === 0) return [];

    const classDefinitions = await db.classDefinition.findMany({
      where: { classKey: { in: unlockedKeys } },
    });
    const existingUnlocks = await db.userClassUnlock.findMany({
      where: { userId, classId: { in: classDefinitions.map((definition) => definition.id) } },
      select: { classId: true },
    });
    const existingIds = new Set(existingUnlocks.map((unlock) => unlock.classId));
    const newlyUnlocked: ClassDefinition[] = [];

    for (const classDefinition of classDefinitions) {
      if (existingIds.has(classDefinition.id)) continue;

      await db.userClassUnlock.create({
        data: {
          userId,
          classId: classDefinition.id,
        },
      });
      await db.notification.create({
        data: {
          userId,
          type: 'class_unlocked',
          title: `${classDefinition.name} 해금`,
          body: '새로운 클래스를 선택할 수 있습니다.',
          data: { class_id: classDefinition.id, class_key: classDefinition.classKey },
        },
      });
      await this.eventsService.log(userId, 'class_unlocked', {
        class_id: classDefinition.id,
        class_key: classDefinition.classKey,
      }, db);
      newlyUnlocked.push(classDefinition);
    }

    return newlyUnlocked.map((classDefinition) => this.toClassState(classDefinition, true, false));
  }

  private async getClassStates(userId: string, db: Db) {
    const [classes, profile, unlocks, growth] = await Promise.all([
      db.classDefinition.findMany({ orderBy: { classKey: 'asc' } }),
      db.profile.findUnique({ where: { userId }, select: { activeClassId: true } }),
      db.userClassUnlock.findMany({ where: { userId }, select: { classId: true } }),
      db.userGrowth.findUniqueOrThrow({ where: { userId } }),
    ]);
    const unlockedIds = new Set(unlocks.map((unlock) => unlock.classId));
    const statLevels = this.growthService.toStatLevelMap(growth);

    return classes.map((classDefinition) =>
      this.toClassState(
        classDefinition,
        unlockedIds.has(classDefinition.id),
        profile?.activeClassId === classDefinition.id,
        statLevels,
      ),
    );
  }

  private toClassState(
    classDefinition: ClassDefinition,
    unlocked: boolean,
    selected: boolean,
    statLevels?: Record<StatType, number>,
  ) {
    const requirements = this.toRequirements(classDefinition.requirements);
    const missing = unlocked ? {} : this.toMissingRequirements(requirements, statLevels);

    return {
      id: classDefinition.id,
      key: classDefinition.classKey,
      name: classDefinition.name,
      unlocked,
      selected,
      requirements,
      missing,
      progress_summary: this.toProgressSummary(classDefinition.name, unlocked, missing),
    };
  }

  private toRequirements(value: Prisma.JsonValue): ClassRequirements {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const source = value as Record<string, unknown>;
    return Object.fromEntries(
      STAT_TYPES.flatMap((stat) => {
        const requirement = source[stat];
        return typeof requirement === 'number' && Number.isFinite(requirement)
          ? [[stat, requirement]]
          : [];
      }),
    ) as ClassRequirements;
  }

  private toMissingRequirements(
    requirements: ClassRequirements,
    statLevels: Record<StatType, number> | undefined,
  ): ClassRequirements {
    return Object.fromEntries(
      Object.entries(requirements).flatMap(([stat, required]) => {
        const key = stat as StatType;
        const missing = Math.max(0, (required ?? 0) - (statLevels?.[key] ?? 1));
        return missing > 0 ? [[key, missing]] : [];
      }),
    ) as ClassRequirements;
  }

  private toProgressSummary(name: string, unlocked: boolean, missing: ClassRequirements) {
    if (unlocked) return `${name} 해금됨`;
    const parts = Object.entries(missing).map(([stat, level]) => `${stat} 레벨 ${level}`);
    if (parts.length === 0) return `${name} 해금 조건을 충족했습니다.`;
    return `${name} 해금까지 ${parts.join(', ')} 남았습니다.`;
  }
}
