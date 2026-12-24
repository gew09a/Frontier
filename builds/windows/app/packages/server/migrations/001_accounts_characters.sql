-- Accounts, login sessions, characters and their items.
-- Forward-only: never edit a migration that has been applied anywhere. Add the next number instead.

create table accounts (
  id            uuid primary key default gen_random_uuid(),
  username      text not null,
  -- Lower case. Usernames are plain ASCII, so lower() means the same in every locale.
  username_key  text not null unique check (username_key = lower(username)),
  password_hash text not null,
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);

-- The token itself is never stored: a copy of this table logs nobody in.
create table sessions (
  token_hash bytea primary key check (octet_length(token_hash) = 32),
  account_id uuid not null references accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_by_account on sessions (account_id);
create index sessions_by_expiry on sessions (expires_at);

create table characters (
  id             uuid primary key default gen_random_uuid(),
  account_id     uuid not null references accounts (id) on delete cascade,
  name           text not null,
  -- Normalised and lower-cased by the server (nameKey in shared/validation.ts), independent of the database locale.
  name_key       text not null,
  class_id       text not null check (class_id in ('warrior', 'mage', 'ranger')),
  level          integer not null default 1 check (level between 1 and 20),
  xp             integer not null default 0 check (xp >= 0),
  zone           text not null,
  -- All null until the character has entered the world once. The ranges also keep NaN and infinity out.
  x              double precision check (x between -100000 and 100000),
  z              double precision check (z between -100000 and 100000),
  yaw            double precision check (yaw between -1000 and 1000),
  -- 0 = dead: comes back at the zone's spawn.
  hp             double precision check (hp between 0 and 1000000000),
  resource       double precision check (resource between 0 and 1000000),
  -- Who may write this row. Every entry into the world takes a new lease and counts versions up from
  -- the stored one; a save needs the current lease and a higher version, so late writes hit nothing.
  lease          uuid,
  save_version   bigint not null default 0,
  created_at     timestamptz not null default now(),
  last_played_at timestamptz,
  deleted_at     timestamptz,
  -- Hooks for v2. No gameplay reads them.
  guild_id       text,
  subclass       text,
  check ((x is null) = (z is null) and (x is null) = (yaw is null))
);
-- A deleted character gives its name back.
create unique index characters_name_taken on characters (name_key) where deleted_at is null;
create index characters_by_account on characters (account_id);

create table character_items (
  -- Assigned when the item drops and kept for life. One row per item in the whole game: a second
  -- copy, anywhere, violates this key and its save is refused.
  uid          uuid primary key,
  character_id uuid not null references characters (id) on delete cascade,
  base         text not null,
  name         text not null,
  slot         text not null check (slot in ('weapon', 'armor', 'trinket')),
  rarity       text not null check (rarity in ('common', 'uncommon', 'rare', 'epic')),
  ilvl         integer not null check (ilvl >= 0),
  stats        jsonb not null check (jsonb_typeof(stats) = 'object'),
  location     text not null check (location in ('bag', 'gear')),
  bag_pos      integer check (bag_pos >= 0),
  check ((location = 'bag') = (bag_pos is not null))
);
create unique index character_items_one_per_gear_slot on character_items (character_id, slot) where location = 'gear';
create unique index character_items_one_per_bag_place on character_items (character_id, bag_pos) where location = 'bag';
