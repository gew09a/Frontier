-- The dungeon master: what it saw, what it proposed, what a person decided, and what came of it.

-- How many characters were in the world when it was last saved. Telemetry is made from the database alone.
alter table world_state add column online integer not null default 0 check (online >= 0);

-- Which kinds of modifiers exist is for the rules to say, and the dungeon master brings new ones.
alter table world_modifiers drop constraint world_modifiers_kind_check;
alter table world_modifiers add constraint world_modifiers_has_kind check (kind <> '');

-- What a request was about: a siege, a directive, a town.
alter table admin_audit add column target text;
update admin_audit set target = coalesce(request ->> 'id', request ->> 'node');

-- What the dungeon master was shown. Sums and places only: no names, no accounts, no chat.
create table telemetry_snapshots (
  id            uuid primary key,
  taken_at      timestamptz not null,
  -- Counters are summed from here on.
  since         timestamptz not null check (since <= taken_at),
  -- On world_state.day.
  day           double precision not null check (day >= 0),
  active_24h    integer not null check (active_24h >= 0),
  wipe_rate     double precision not null check (wipe_rate between 0 and 1),
  active_sieges integer not null check (active_sieges >= 0),
  snapshot      jsonb not null check (jsonb_typeof(snapshot) = 'object')
);
create index telemetry_snapshots_by_time on telemetry_snapshots (taken_at);
create index telemetry_snapshots_by_day on telemetry_snapshots (day);

create table dm_directives (
  id          uuid primary key,
  created_at  timestamptz not null,
  -- On world_state.day.
  day         double precision not null check (day >= 0),
  provider    text not null check (provider in ('mock', 'openai')),
  model       text,
  trigger     text not null check (trigger in ('manual', 'schedule')),
  status      text not null check (status in ('PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUPERSEDED', 'FAILED')),
  -- Counts edits. Whoever decides has to name the one they were looking at.
  revision    integer not null default 1 check (revision >= 1),
  directive   jsonb not null check (jsonb_typeof(directive) = 'object'),
  -- As the provider returned it. Never changed.
  original    jsonb not null check (jsonb_typeof(original) = 'object'),
  -- What the guardrails removed from it when it was proposed.
  trimmed     jsonb not null check (jsonb_typeof(trimmed) = 'array'),
  -- While it is pending both are worked out anew on every read. These are the ones at the last change; for good once it is decided.
  violations  jsonb not null check (jsonb_typeof(violations) = 'array'),
  diff        jsonb not null check (jsonb_typeof(diff) = 'array'),
  snapshot_id uuid not null references telemetry_snapshots (id),
  decided_by  text,
  decided_at  timestamptz,
  decided_day double precision check (decided_day >= 0),
  note        text,
  constraint dm_directives_decided check ((status = 'PENDING_APPROVAL') = (decided_at is null) and (decided_at is null) = (decided_by is null))
);
-- A newer proposal replaces the one that is waiting.
create unique index dm_directives_one_pending on dm_directives ((status)) where status = 'PENDING_APPROVAL';
create index dm_directives_by_time on dm_directives (created_at);
create index dm_directives_by_status on dm_directives (status, created_at);
create index dm_directives_by_snapshot on dm_directives (snapshot_id);

-- What people in the towns are talking about, because a directive said so.
create table rumors (
  id           uuid primary key,
  directive_id uuid references dm_directives (id) on delete set null,
  node         text not null references nodes (id),
  text         text not null check (text <> ''),
  day          double precision not null check (day >= 0),
  at           timestamptz not null default now()
);
create index rumors_by_time on rumors (at);

-- The memory of the dungeon master: what it wanted, what a person said to that, and what came of it.
-- A view, so that the outcome of a siege is known here in the moment it is decided. Sieges a directive
-- has declared carry its id in declared_by.
create index sieges_by_origin on sieges (declared_by);
create view dm_history as
  select d.id, coalesce(d.decided_day, d.day) as day, d.directive ->> 'tension' as tension, d.directive ->> 'summary' as summary,
    d.status, d.decided_by, d.decided_at, d.note, d.diff as changes,
    coalesce((
      select jsonb_agg(jsonb_build_object('node', s.node, 'stage', s.stage, 'meter', s.meter, 'outcome', s.outcome, 'calledOff', s.ended_day is not null and s.outcome is null) order by s.started_day, s.id)
      from sieges s where s.declared_by = 'dm:' || d.id::text), '[]'::jsonb) as sieges
  from dm_directives d where d.status in ('APPROVED', 'REJECTED', 'FAILED');
