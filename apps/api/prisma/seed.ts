import { PrismaClient, QuestType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const classes = [
    ['scholar', 'Scholar', 'Learning-focused class for readers and students.', { INT: 5 }],
    ['warrior', 'Warrior', 'Strength-focused class for physical challengers.', { STR: 5 }],
    ['sage', 'Sage', 'Wisdom-focused class for meditation and reflection.', { WIS: 5 }],
    ['bard', 'Bard', 'Expression-focused class for creators and communicators.', { CHA: 4, CRE: 3 }],
    ['ranger', 'Ranger', 'Action-focused class for active explorers.', { STR: 3, DEX: 4 }],
    ['alchemist', 'Alchemist', 'Health experiment class combining knowledge and vitality.', { INT: 3, VIT: 4 }],
    ['architect', 'Architect', 'System builder class combining intelligence and execution.', { INT: 3, DEX: 5 }],
  ] as const;

  for (const [classKey, name, description, requirements] of classes) {
    await prisma.classDefinition.upsert({
      where: { classKey },
      create: { classKey, name, description, requirements },
      update: { name, description, requirements, passiveBonus: {} },
    });
  }

  const quests = [
    {
      questKey: 'daily_first_steps',
      title: '첫 걸음',
      description: '오늘 습관 1개를 완료하세요.',
      questType: QuestType.DAILY_COMPLETION,
      requirements: { target_count: 1 },
      reward: { gold: 20, bonus_exp: 5 },
    },
    {
      questKey: 'daily_triple_action',
      title: '세 번의 실천',
      description: '오늘 습관 3개를 완료하세요.',
      questType: QuestType.DAILY_COMPLETION,
      requirements: { target_count: 3 },
      reward: { gold: 50, bonus_exp: 15 },
    },
    {
      questKey: 'weekly_knowledge_tower',
      title: '지식의 탑',
      description: '이번 주 INT 습관을 5회 완료하세요.',
      questType: QuestType.WEEKLY_STAT,
      requirements: { target_stat: 'INT', target_count: 5 },
      reward: { gold: 120, badge: 'apprentice_scholar' },
    },
    {
      questKey: 'weekly_vitality_grove',
      title: '회복의 숲',
      description: '이번 주 VIT 습관을 5회 완료하세요.',
      questType: QuestType.WEEKLY_STAT,
      requirements: { target_stat: 'VIT', target_count: 5 },
      reward: { gold: 120, badge: 'steady_vitality' },
    },
  ];

  for (const quest of quests) {
    await prisma.quest.upsert({
      where: { questKey: quest.questKey },
      create: quest,
      update: { ...quest, isActive: true },
    });
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
