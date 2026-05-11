import { ClassesService } from './classes.service';
import { GrowthService } from '../growth/growth.service';

describe('ClassesService', () => {
  it('returns missing stat levels and progress summary for all locked P0 classes', async () => {
    const db = new InMemoryClassesDb();
    const service = createClassesService(db);

    const result = await service.listClasses('user-1');

    expect(result.items).toHaveLength(7);
    expect(result.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: 'scholar',
          missing: { INT: 4 },
          progress_summary: 'Scholar 해금까지 INT 레벨 4 남았습니다.',
        }),
        expect.objectContaining({
          key: 'warrior',
          missing: { STR: 4 },
        }),
        expect.objectContaining({
          key: 'sage',
          missing: { WIS: 4 },
        }),
        expect.objectContaining({
          key: 'bard',
          missing: { CHA: 3, CRE: 2 },
        }),
        expect.objectContaining({
          key: 'ranger',
          missing: { STR: 2, DEX: 3 },
        }),
        expect.objectContaining({
          key: 'alchemist',
          missing: { INT: 2, VIT: 3 },
        }),
        expect.objectContaining({
          key: 'architect',
          missing: { INT: 2, DEX: 4 },
        }),
      ]),
    );
  });

  it('clears missing requirements for unlocked and selected classes', async () => {
    const db = new InMemoryClassesDb({
      intExp: 1280,
      unlocks: [{ classId: 'class-scholar' }],
      activeClassId: 'class-scholar',
    });
    const service = createClassesService(db);

    const result = await service.listClasses('user-1');
    const scholar = result.items.find((item) => item.key === 'scholar');

    expect(scholar).toEqual(
      expect.objectContaining({
        unlocked: true,
        selected: true,
        missing: {},
        progress_summary: 'Scholar 해금됨',
      }),
    );
  });
});

function createClassesService(db: InMemoryClassesDb) {
  const growthService = new GrowthService(db as never, {} as never);
  return new ClassesService(db as never, growthService, {} as never);
}

class InMemoryClassesDb {
  classDefinitions = [
    makeClassDefinition('class-scholar', 'scholar', 'Scholar', { INT: 5 }),
    makeClassDefinition('class-warrior', 'warrior', 'Warrior', { STR: 5 }),
    makeClassDefinition('class-sage', 'sage', 'Sage', { WIS: 5 }),
    makeClassDefinition('class-bard', 'bard', 'Bard', { CHA: 4, CRE: 3 }),
    makeClassDefinition('class-ranger', 'ranger', 'Ranger', { STR: 3, DEX: 4 }),
    makeClassDefinition('class-alchemist', 'alchemist', 'Alchemist', { INT: 3, VIT: 4 }),
    makeClassDefinition('class-architect', 'architect', 'Architect', { INT: 3, DEX: 5 }),
  ];
  unlocks: Array<{ classId: string }> = [];
  activeClassId: string | null = null;
  growth = makeGrowth({});

  constructor(input: { intExp?: number; unlocks?: Array<{ classId: string }>; activeClassId?: string } = {}) {
    this.unlocks = input.unlocks ?? [];
    this.activeClassId = input.activeClassId ?? null;
    this.growth = makeGrowth({ intExp: input.intExp ?? 0 });
  }

  classDefinition = {
    findMany: jest.fn(async () => this.classDefinitions),
  };

  profile = {
    findUnique: jest.fn(async () => ({ activeClassId: this.activeClassId })),
  };

  userClassUnlock = {
    findMany: jest.fn(async () => this.unlocks),
  };

  userGrowth = {
    findUniqueOrThrow: jest.fn(async () => this.growth),
  };
}

function makeClassDefinition(
  id: string,
  classKey: string,
  name: string,
  requirements: Record<string, number>,
) {
  return {
    id,
    classKey,
    name,
    description: `${name} class`,
    requirements,
    passiveBonus: {},
    createdAt: new Date('2026-05-01T00:00:00.000Z'),
  };
}

function makeGrowth(input: { intExp?: number }) {
  return {
    userId: 'user-1',
    totalExp: 0,
    level: 1,
    intExp: input.intExp ?? 0,
    strExp: 0,
    vitExp: 0,
    wisExp: 0,
    chaExp: 0,
    creExp: 0,
    dexExp: 0,
    gold: 0,
    updatedAt: new Date('2026-05-01T00:00:00.000Z'),
  };
}
