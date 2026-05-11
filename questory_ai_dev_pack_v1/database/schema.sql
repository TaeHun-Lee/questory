-- Questory MVP PostgreSQL schema
-- Generated as an implementation starting point.
-- Timestamps are stored in UTC.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$ BEGIN
  CREATE TYPE stat_type AS ENUM ('INT', 'STR', 'VIT', 'WIS', 'CHA', 'CRE', 'DEX');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE habit_frequency AS ENUM ('daily', 'weekly');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE habit_difficulty AS ENUM ('easy', 'normal', 'hard', 'epic');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE visibility_type AS ENUM ('private', 'party_only', 'friends', 'public');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE quest_type AS ENUM ('daily_completion', 'weekly_stat', 'class_trial', 'party_boss');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE quest_status AS ENUM ('active', 'completed', 'claimed', 'expired');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE feed_event_type AS ENUM ('habit_completed', 'level_up', 'class_unlocked', 'quest_completed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nickname text NOT NULL,
  avatar_seed text NOT NULL DEFAULT 'default',
  timezone text NOT NULL DEFAULT 'Asia/Seoul',
  default_visibility visibility_type NOT NULL DEFAULT 'private',
  active_class_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_growth (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_exp integer NOT NULL DEFAULT 0 CHECK (total_exp >= 0),
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1),
  int_exp integer NOT NULL DEFAULT 0 CHECK (int_exp >= 0),
  str_exp integer NOT NULL DEFAULT 0 CHECK (str_exp >= 0),
  vit_exp integer NOT NULL DEFAULT 0 CHECK (vit_exp >= 0),
  wis_exp integer NOT NULL DEFAULT 0 CHECK (wis_exp >= 0),
  cha_exp integer NOT NULL DEFAULT 0 CHECK (cha_exp >= 0),
  cre_exp integer NOT NULL DEFAULT 0 CHECK (cre_exp >= 0),
  dex_exp integer NOT NULL DEFAULT 0 CHECK (dex_exp >= 0),
  gold integer NOT NULL DEFAULT 0 CHECK (gold >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS habits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  category text NOT NULL,
  stat_type stat_type NOT NULL,
  frequency habit_frequency NOT NULL DEFAULT 'daily',
  difficulty habit_difficulty NOT NULL DEFAULT 'normal',
  visibility visibility_type NOT NULL DEFAULT 'private',
  base_exp integer NOT NULL DEFAULT 25 CHECK (base_exp >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_habits_user_active ON habits(user_id) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_habits_stat_type ON habits(stat_type);

CREATE TABLE IF NOT EXISTS habit_schedules (
  habit_id uuid PRIMARY KEY REFERENCES habits(id) ON DELETE CASCADE,
  weekdays integer[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6],
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (array_length(weekdays, 1) >= 1)
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  habit_id uuid NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  completed_at timestamptz NOT NULL DEFAULT now(),
  exp_gained integer NOT NULL CHECK (exp_gained >= 0),
  stat_type stat_type NOT NULL,
  client_note text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (user_id, habit_id, scheduled_date)
);

CREATE INDEX IF NOT EXISTS idx_habit_logs_user_date ON habit_logs(user_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_habit_logs_habit ON habit_logs(habit_id);

CREATE TABLE IF NOT EXISTS class_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL,
  requirements jsonb NOT NULL,
  passive_bonus jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_class_unlocks (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES class_definitions(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  selected_at timestamptz,
  PRIMARY KEY (user_id, class_id)
);

ALTER TABLE profiles
  ADD CONSTRAINT fk_profiles_active_class
  FOREIGN KEY (active_class_id) REFERENCES class_definitions(id);

CREATE TABLE IF NOT EXISTS quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quest_key text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL,
  quest_type quest_type NOT NULL,
  requirements jsonb NOT NULL,
  reward jsonb NOT NULL,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quest_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  quest_id uuid NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  target integer NOT NULL CHECK (target >= 1),
  status quest_status NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  claimed_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (user_id, quest_id)
);

CREATE INDEX IF NOT EXISTS idx_quest_progress_user_status ON quest_progress(user_id, status);

CREATE TABLE IF NOT EXISTS feed_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type feed_event_type NOT NULL,
  visibility visibility_type NOT NULL DEFAULT 'private',
  message text NOT NULL,
  source_type text,
  source_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_feed_posts_visibility_created ON feed_posts(visibility, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_feed_posts_user_created ON feed_posts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reaction_type text NOT NULL CHECK (reaction_type IN ('cheer', 'respect', 'fire')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (post_id, user_id, reaction_type)
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  target_post_id uuid REFERENCES feed_posts(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (reason IN ('spam', 'harassment', 'privacy', 'inappropriate', 'other')),
  description text,
  status report_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS blocks (
  blocker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_user_id),
  CHECK (blocker_id <> blocked_user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS event_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_name text NOT NULL,
  properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_logs_name_time ON event_logs(event_name, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_event_logs_user_time ON event_logs(user_id, occurred_at DESC);
