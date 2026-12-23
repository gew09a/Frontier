-- Finds of the continent: what a character has been told of (0), found (1), done there (2, or the date in ms from
-- which it can be done again) and brought word of (3), by the id of the find; `id#n` for the nth choice there.
alter table characters
  add column finds jsonb not null default '{}' check (jsonb_typeof(finds) = 'object');
