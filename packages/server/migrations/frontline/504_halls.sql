-- Halls (docs/FRONTLINE.md): how often each has been cleared, by whom and how it stands with it, one row; its rules make of it what they need (shared/src/frontline/halls).
create table front_halls (
  id    boolean primary key default true check (id),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);

-- On which day somebody was last about, counted from 1970: how many clears a hall takes goes by how many people have been here within a week.
create table front_about (
  character_id uuid primary key references characters (id) on delete cascade,
  day          integer not null
);
