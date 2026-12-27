-- Who plays with whom, written down when a server says goodbye and taken out by the next one: an update must not part friends.
-- Empty at any other time. Whoever has not come back by `until` has lost his place, as he would have with the server running.
create table parties_kept (
  -- One character is in one party at most.
  character_id uuid primary key references characters (id) on delete cascade,
  -- Which of them belong together. Means nothing beyond this table.
  party        integer not null,
  leads        boolean not null,
  -- The order in which they have come.
  place        smallint not null check (place >= 0),
  until        timestamptz not null
);
create unique index parties_kept_leader on parties_kept (party) where leads;
