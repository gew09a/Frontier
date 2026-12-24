-- Briarvale: money, goods, what trainers have taught, places seen, and the quests of its people.

alter table characters
  -- Copper. 100 are a silver, 10,000 a gold.
  add column coins  integer not null default 0 check (coins between 0 and 100000000),
  -- Good and how many of it. Checked against the list of goods when it is read.
  add column goods  jsonb   not null default '{}' check (jsonb_typeof(goods) = 'object'),
  -- Ability and its rank. Null: never met a trainer (everybody from before this migration); then all
  -- abilities of the character's level are known, as they always were.
  add column skills jsonb   check (skills is null or jsonb_typeof(skills) = 'object'),
  -- Areas of Briarvale the character has been to.
  add column seen   text[]  not null default '{}';

-- One row per tale and character: in progress, or done for good. The tales themselves are game data.
create table character_tales (
  character_id uuid not null references characters (id) on delete cascade,
  tale_id      text not null check (tale_id like 'tale:%'),
  status       text not null check (status in ('active', 'done')),
  -- Progress on each goal. Null once it is done.
  parts        integer[],
  -- The order in which things happened: how the log is sorted.
  changed_at   timestamptz not null default now(),
  primary key (character_id, tale_id),
  constraint character_tales_shape check ((status = 'done') = (parts is null))
);
