-- Trouble behind the lines (docs/FRONTLINE.md): what is going on where, one row; its rules make of it what they need (shared/src/frontline/incidents).
create table front_trouble (
  id    boolean primary key default true check (id),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

-- What somebody has taken out of an ancient cache, and in which week: once a week for each of them.
create table front_caches (
  character_id uuid not null references characters (id) on delete cascade,
  place        text not null check (length(place) <= 64),
  week         integer not null,
  primary key (character_id, place)
);

-- What the game master has proposed, what a person has said to it, and what came of it.
create table front_orders (
  id         uuid primary key,
  at         timestamptz not null default now(),
  status     text not null check (status in ('waiting', 'approved', 'rejected', 'running', 'done', 'failed', 'stale')),
  state      jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);
create index front_orders_at on front_orders (at desc);
