-- Rows the game could not make sense of when it read them: written by an older version, or by hand.
-- They are moved here instead of being played with, so that one bad row costs one item or quest for a
-- while, and not a character or the server. Nothing is deleted: repair the row and put it back.
create table quarantine (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  source       text not null check (source <> ''),
  character_id uuid references characters (id) on delete cascade,
  row          jsonb not null check (jsonb_typeof(row) = 'object'),
  problem      text not null
);
create index quarantine_by_character on quarantine (character_id);
