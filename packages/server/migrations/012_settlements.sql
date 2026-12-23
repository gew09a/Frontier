-- Settlements of the continent: what people have made of a place, who runs it, and what each of them has done there.

-- A row appears when the first thing happens there. No foreign keys from here to there and back: a settlement is
-- saved together with the whole world, and one deleted character must never keep the world from being saved.
create table settlements (
  -- The land's own name for the site, or c_... for a place somebody has chartered.
  id           text primary key check (id ~ '^[a-z0-9_:-]{1,64}$'),
  origin       text not null check (origin in ('site', 'charter')),
  x            double precision not null check (x between -100000 and 100000),
  z            double precision not null check (z between -100000 and 100000),
  yaw          double precision not null,
  region       text not null check (region <> ''),
  name         text not null check (char_length(name) between 1 and 40),
  stage        smallint not null check (stage between 0 and 7),
  xp           double precision not null check (xp between 0 and 1e12),
  -- Copper.
  treasury     double precision not null check (treasury between 0 and 1e12),
  -- Who runs it. The name and the dates are in state.
  steward      uuid,
  -- Everything else: buildings, works, policies, helpers, news. Checked when it is read (db/settlements.ts).
  state        jsonb not null check (jsonb_typeof(state) = 'object'),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- What one character has done for one place: their standing there.
create table settlement_deeds (
  settlement   text not null,
  character_id uuid not null references characters (id) on delete cascade,
  -- As they were called when they did it.
  name         text not null,
  total        double precision not null check (total between 0 and 1e12),
  -- Whole days on world_state.clock_ms; today counts for that day only.
  day          integer not null check (day >= 0),
  today        double precision not null check (today between 0 and 1e12),
  updated_at   timestamptz not null default now(),
  primary key (settlement, character_id)
);
create index settlement_deeds_character on settlement_deeds (character_id);

-- Where a character lives, and what they have taken off the notice boards.
create table settlement_folk (
  character_id uuid primary key references characters (id) on delete cascade,
  home         text,
  tasks        jsonb not null check (jsonb_typeof(tasks) = 'array'),
  -- Notice -> world clock at which it was done.
  done         jsonb not null check (jsonb_typeof(done) = 'object'),
  updated_at   timestamptz not null default now()
);
