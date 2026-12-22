-- The continent: waystones a character has touched, by the id of the place they stand at. One can travel
-- between them, and the dead wake up at the nearest.
alter table characters
  add column ways text[] not null default '{}' check (array_position(ways, null) is null and cardinality(ways) <= 500);
