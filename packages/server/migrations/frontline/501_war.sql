-- The second world (docs/FRONTLINE.md). Only in its own schema: the Aldermark knows nothing of these.

-- How the war stands at each node: what NodeState says, checked when it is read (db/frontline.ts).
create table front_nodes (
  id         text primary key check (id ~ '^n[0-8]$'),
  state      jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);

-- Whoever is on the road: wagons, raiders, warbands.
create table front_convoys (
  id    integer primary key,
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

-- The land as a whole, one row: alert, the enemy's troops, the war's own clock in ms, which stands still while no server runs, and the next number for a convoy.
create table front_land (
  id     boolean primary key default true check (id),
  alert  double precision not null default 0 check (alert between 0 and 100),
  budget jsonb not null default '{}' check (jsonb_typeof(budget) = 'object'),
  now    double precision not null default 0 check (now between 0 and 1e15),
  next   integer not null default 1,
  more   jsonb not null default '{}' check (jsonb_typeof(more) = 'object')
);

-- What has happened, for whoever comes back the next day.
create table front_history (
  id    bigint generated always as identity primary key,
  at    timestamptz not null default now(),
  node  text,
  kind  text not null,
  text  text not null
);

-- What a character is in this war, and in no other world: deeds (they make the rank), and which special effects of gear he has woken.
create table front_people (
  character_id uuid primary key references characters (id) on delete cascade,
  deeds        double precision not null default 0 check (deeds >= 0),
  mastery      jsonb not null default '{}' check (jsonb_typeof(mastery) = 'object')
);
