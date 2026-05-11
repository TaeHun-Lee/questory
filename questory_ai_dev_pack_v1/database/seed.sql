-- Questory MVP seed data

INSERT INTO class_definitions (class_key, name, description, requirements, passive_bonus)
VALUES
  ('scholar', 'Scholar', 'Learning-focused class for readers and students.', '{"INT":5}', '{}'),
  ('warrior', 'Warrior', 'Strength-focused class for physical challengers.', '{"STR":5}', '{}'),
  ('sage', 'Sage', 'Wisdom-focused class for meditation and reflection.', '{"WIS":5}', '{}'),
  ('bard', 'Bard', 'Expression-focused class for creators and communicators.', '{"CHA":4,"CRE":3}', '{}'),
  ('ranger', 'Ranger', 'Action-focused class for active explorers.', '{"STR":3,"DEX":4}', '{}'),
  ('alchemist', 'Alchemist', 'Health experiment class combining knowledge and vitality.', '{"INT":3,"VIT":4}', '{}'),
  ('architect', 'Architect', 'System builder class combining intelligence and execution.', '{"INT":3,"DEX":5}', '{}')
ON CONFLICT (class_key) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  requirements = EXCLUDED.requirements,
  passive_bonus = EXCLUDED.passive_bonus;

INSERT INTO quests (quest_key, title, description, quest_type, requirements, reward)
VALUES
  (
    'daily_first_steps',
    '첫 걸음',
    '오늘 습관 1개를 완료하세요.',
    'daily_completion',
    '{"target_count":1}',
    '{"gold":20,"bonus_exp":5}'
  ),
  (
    'daily_triple_action',
    '세 번의 실천',
    '오늘 습관 3개를 완료하세요.',
    'daily_completion',
    '{"target_count":3}',
    '{"gold":50,"bonus_exp":15}'
  ),
  (
    'weekly_knowledge_tower',
    '지식의 탑',
    '이번 주 INT 습관을 5회 완료하세요.',
    'weekly_stat',
    '{"target_stat":"INT","target_count":5}',
    '{"gold":120,"badge":"apprentice_scholar"}'
  ),
  (
    'weekly_vitality_grove',
    '회복의 숲',
    '이번 주 VIT 습관을 5회 완료하세요.',
    'weekly_stat',
    '{"target_stat":"VIT","target_count":5}',
    '{"gold":120,"badge":"steady_vitality"}'
  )
ON CONFLICT (quest_key) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  quest_type = EXCLUDED.quest_type,
  requirements = EXCLUDED.requirements,
  reward = EXCLUDED.reward,
  is_active = true;
