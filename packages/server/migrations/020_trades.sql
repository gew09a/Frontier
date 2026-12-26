-- What two players have given each other. Written in the same transaction as their two bags, so there is never one without the other,
-- and never twice. Nothing in the game reads it: it is for whoever runs the world, to see who gave what to whom. 017 is not needed for it.
create table trades (
  -- Made by the server when both have agreed. A write that is repeated finds it here already.
  id          uuid primary key,
  at          timestamptz not null default date_trunc('milliseconds', now()),
  zone        text not null,
  a_character uuid references characters (id) on delete set null,
  b_character uuid references characters (id) on delete set null,
  -- As they were called and what level they had: { character, name, level, items: [{ uid, name, rarity, ilvl }], goods: { id: n }, coins, worth }.
  a           jsonb not null check (jsonb_typeof(a) = 'object'),
  b           jsonb not null check (jsonb_typeof(b) = 'object'),
  check (a_character <> b_character)
);
create index trades_by_time on trades (at desc);
create index trades_by_a on trades (a_character, at desc);
create index trades_by_b on trades (b_character, at desc);
