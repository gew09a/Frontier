-- The living world: nodes, the world clock, quests in progress, and counters for the dungeon master.

create table world_state (
  -- One row, ever.
  id           boolean primary key default true check (id),
  -- Game clock in days since the world began. Advances only while a server runs this world.
  day          double precision not null default 0 check (day between 0 and 1000000000),
  -- Milliseconds this world has been running, over all restarts. Quest cooldowns are measured on it.
  clock_ms     double precision not null default 0 check (clock_ms between 0 and 1e15),
  -- Which server may write the world, and the last version it wrote. Same idea as characters.lease.
  lease        uuid,
  save_version bigint not null default 0,
  -- Last batch of counters that was added, so that a repeated batch is recognised and not added twice.
  counter_batch bigint not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table nodes (
  id                text primary key check (id in (
    'cinder_throne', 'ashen_ford', 'broken_spire', 'grimwatch', 'stonewake', 'highmoor', 'millbrook', 'amberfield', 'dawnhold')),
  owner             text not null check (owner in ('player', 'ai', 'neutral')),
  tier              smallint not null check (tier between 0 and 4),
  xp                double precision not null check (xp between 0 and 1000000000),
  stronghold        smallint not null check (stronghold between 0 and 3),
  stronghold_growth double precision not null check (stronghold_growth between 0 and 100),
  pressure          double precision not null check (pressure between 0 and 100),
  ruined            boolean not null,
  -- Hook for v2. No gameplay reads it.
  pvp_enabled       boolean not null default false,
  updated_at        timestamptz not null default now(),
  -- A stronghold stands on enemy ground, and enemy ground has one. Nobody builds a town there.
  constraint nodes_stronghold_is_ai check ((stronghold > 0) = (owner = 'ai')),
  constraint nodes_ai_has_no_town check (owner <> 'ai' or tier = 0),
  constraint nodes_ruins_have_no_town check (not ruined or tier = 0),
  constraint nodes_town_has_people check (tier = 0 or owner = 'player'),
  -- The Heartland can be raided, never razed, captured or ruined.
  constraint nodes_heartland_stands check (id <> 'cinder_throne' or (owner = 'ai' and stronghold = 3 and not ruined)),
  -- The enemy does not settle on the player side.
  constraint nodes_player_side_is_free check (id not in ('stonewake', 'highmoor', 'millbrook', 'amberfield', 'dawnhold') or owner <> 'ai')
);

-- A quest in the log of a character (status active or ready), or the wait until it is offered again
-- (status cooldown). Never both: it is one row per character and quest.
create table character_quests (
  character_id   uuid not null references characters (id) on delete cascade,
  quest_id       text not null check (quest_id <> ''),
  status         text not null check (status in ('active', 'ready', 'cooldown')),
  -- The quest as it was when it was accepted, so it can be finished even if the rules change.
  def            jsonb check (jsonb_typeof(def) = 'object'),
  progress       integer check (progress >= 0),
  accepted_at    timestamptz,
  -- On world_state.clock_ms.
  cooldown_until double precision check (cooldown_until between 0 and 1e15),
  primary key (character_id, quest_id),
  constraint character_quests_shape check (case when status = 'cooldown'
    then cooldown_until is not null and def is null and progress is null and accepted_at is null
    else cooldown_until is null and def is not null and progress is not null and accepted_at is not null end),
  constraint character_quests_def_matches check (def is null or def ->> 'id' = quest_id)
);

-- What happened, added up per real hour. '' = not in any node, or no further detail.
create table world_counters (
  hour    timestamptz not null check (hour = date_trunc('hour', hour, 'UTC')),
  counter text not null check (counter <> ''),
  node    text not null default '',
  detail  text not null default '',
  value   double precision not null check (value >= 0),
  primary key (hour, counter, node, detail)
);
create view world_counters_daily as
  select date_trunc('day', hour, 'UTC') as day, counter, node, detail, sum(value) as value from world_counters group by 1, 2, 3, 4;

-- Who was in the world in which hour. Different people cannot be added up, so they are listed.
create table active_characters (
  hour         timestamptz not null check (hour = date_trunc('hour', hour, 'UTC')),
  character_id uuid not null references characters (id) on delete cascade,
  primary key (hour, character_id)
);
