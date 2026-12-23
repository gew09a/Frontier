-- The holds of the Host on the continent: who has them. A row appears when the first thing happens to one; every
-- hold without a row is as it was on the first day, in the Host's hands. Where a hold is and what it is called
-- stands in the code (shared/src/war/defs.ts), not here.
create table war_holds (
  id           text primary key check (id ~ '^[a-z0-9_:-]{1,64}$'),
  owner        text not null check (owner in ('host', 'free')),
  strength     smallint not null check (strength between 0 and 3),
  -- How far the taking has come.
  held         double precision not null check (held between 0 and 1),
  -- When it last changed hands, and when they set out to take it back, on world_state.clock_ms.
  since        double precision not null check (since between 0 and 1e15),
  back_at      double precision check (back_at between 0 and 1e15),
  -- How often they have come in vain.
  tries        integer not null check (tries between 0 and 1000000),
  updated_at   timestamptz not null default now()
);

-- War parties on their way. Patrols and wagons are not worth a row: there are always some.
create table war_marches (
  id           text primary key check (id ~ '^[a-z0-9_:.-]{1,100}$'),
  source       text not null check (source <> ''),
  target       text not null check (target <> ''),
  -- Metres they have gone.
  gone         double precision not null check (gone between 0 and 1e6),
  strength     smallint not null check (strength between 0 and 3),
  -- Who is left of them: enemy ids. Checked when it is read (db/war.ts).
  men          jsonb not null check (jsonb_typeof(men) = 'array')
);
