-- Siege campaigns and what they leave behind, rewards for people who were offline, and a record of
-- everything done through the admin API.

-- Real milliseconds per game day, when an administrator has set it. Null: whatever the server is configured with.
alter table world_state add column day_ms double precision check (day_ms between 1 and 1e12);

-- One row per campaign, for good. Running: ended_day is null. History: outcome, final meter, ended_day.
-- Called off (ended_day without an outcome): the town it was about is gone, or a developer reset the map.
create table sieges (
  id               text primary key check (id <> ''),
  node             text not null references nodes (id) check (node <> 'cinder_throne'),
  from_node        text not null references nodes (id),
  stage            text not null check (stage in ('buildup', 'skirmish', 'assault', 'climax', 'aftermath')),
  -- -100: the town falls. +100: the siege breaks.
  meter            double precision not null check (meter between -100 and 100),
  intensity        smallint not null check (intensity between 1 and 3),
  -- Game days since it was declared.
  days             double precision not null check (days between 0 and 1000000),
  boss_spawned     boolean not null,
  boss_killed      boolean not null,
  outcome          text check (outcome in ('victory', 'defeat')),
  resolved_at_days double precision check (resolved_at_days between 0 and days),
  declared_by      text not null check (declared_by <> ''),
  -- On world_state.day.
  started_day      double precision not null check (started_day >= 0),
  ended_day        double precision check (ended_day >= started_day),
  declared_at      timestamptz not null default now(),
  resolved_at      timestamptz,
  ended_at         timestamptz,
  updated_at       timestamptz not null default now(),
  constraint sieges_two_places check (node <> from_node),
  constraint sieges_decided_means_aftermath check (ended_day is not null or (outcome is not null) = (stage = 'aftermath')),
  constraint sieges_decided_at_some_point check (ended_day is not null or (outcome is not null) = (resolved_at_days is not null)),
  constraint sieges_boss_was_there check (boss_spawned or not boss_killed)
);
create unique index sieges_one_undecided_per_node on sieges (node) where outcome is null and ended_day is null;
create index sieges_running on sieges (id) where ended_day is null;

create table siege_quests (
  id         text primary key,
  siege_id   text not null references sieges (id) on delete cascade,
  source     text not null check (source in ('system', 'dm')),
  def        jsonb not null check (jsonb_typeof(def) = 'object'),
  open       boolean not null,
  created_at timestamptz not null default now(),
  constraint siege_quests_def_matches check (def ->> 'id' = id and def ->> 'siegeId' = siege_id)
);
create index siege_quests_by_siege on siege_quests (siege_id);

-- What each character pushed the meter by, in points, and the effort that decides about their reward.
create table siege_contributions (
  siege_id     text not null references sieges (id) on delete cascade,
  character_id uuid not null references characters (id) on delete cascade,
  kills        double precision not null default 0 check (kills between 0 and 1e9),
  quests       double precision not null default 0 check (quests between 0 and 1e9),
  boss         double precision not null default 0 check (boss between 0 and 1e9),
  effort       double precision not null default 0 check (effort between 0 and 1e9),
  updated_at   timestamptz not null default now(),
  primary key (siege_id, character_id)
);
create index siege_contributions_by_character on siege_contributions (character_id);

-- Rewards waiting for someone who was not there. Marked as claimed in the transaction that stores the
-- character who got them, so they are paid once: never twice, never not at all.
create table pending_rewards (
  id           uuid primary key,
  character_id uuid not null references characters (id) on delete cascade,
  siege_id     text references sieges (id) on delete set null,
  payload      jsonb not null check (jsonb_typeof(payload) = 'object'),
  created_at   timestamptz not null default now(),
  claimed_at   timestamptz
);
create index pending_rewards_waiting on pending_rewards (character_id) where claimed_at is null;

-- Temporary effects, on one node or (null) everywhere.
create table world_modifiers (
  id         text primary key check (id <> ''),
  node       text references nodes (id),
  kind       text not null check (kind in ('counter_offensive', 'affix', 'loot')),
  payload    jsonb not null check (jsonb_typeof(payload) = 'object'),
  -- On world_state.day.
  until_day  double precision not null check (until_day between 0 and 1000000000),
  created_at timestamptz not null default now()
);

-- What happened to the world, in words, for the dungeon master. Only ever added to.
create table world_history (
  id       uuid primary key,
  at       timestamptz not null default now(),
  day      double precision not null check (day >= 0),
  kind     text not null check (kind <> ''),
  node     text references nodes (id),
  siege_id text,
  text     text not null
);
create index world_history_by_time on world_history (at);

create table admin_audit (
  -- Made by the server, so that a repeated save is recognised.
  id          uuid primary key,
  at          timestamptz not null,
  -- Everyone shares one token, so who it was is told by where it came from.
  actor       text not null,
  address     text not null,
  action      text not null,
  request     jsonb not null,
  -- False: refused by the rules, and nothing changed.
  ok          boolean not null,
  before      jsonb,
  after       jsonb,
  message     text
);
create index admin_audit_by_time on admin_audit (at);
