-- Friends, requests and blocks. All of it is between accounts, not between characters: whoever is a friend is one with everybody
-- he plays. A character is only noted where it is the name somebody is known by. Nothing in here depends on 017 or 018.

create table friendships (
  -- Each pair once: the smaller id first.
  a     uuid not null references accounts (id) on delete cascade,
  b     uuid not null references accounts (id) on delete cascade,
  since timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index friendships_by_b on friendships (b);

-- Waits until it is answered, however long the other one is away.
create table friend_requests (
  from_account   uuid not null references accounts (id) on delete cascade,
  to_account     uuid not null references accounts (id) on delete cascade,
  -- Who asked, and who was asked: neither learns of the other's further characters before both have agreed.
  from_character uuid not null references characters (id) on delete cascade,
  to_character   uuid not null references characters (id) on delete cascade,
  at             timestamptz not null default now(),
  primary key (from_account, to_account),
  check (from_account <> to_account)
);
create index friend_requests_by_receiver on friend_requests (to_account);

-- A request from somebody who is blocked is kept like any other, and shown to nobody but himself: that is how he does not notice.
create table friend_blocks (
  account_id uuid not null references accounts (id) on delete cascade,
  blocked_id uuid not null references accounts (id) on delete cascade,
  -- As whom he was blocked.
  character_id uuid not null references characters (id) on delete cascade,
  at         timestamptz not null default now(),
  primary key (account_id, blocked_id),
  check (account_id <> blocked_id)
);

create table friend_accounts (
  account_id uuid primary key references accounts (id) on delete cascade,
  -- May strangers see him among those who are playing?
  listed     boolean not null default true,
  -- When he last went. Null: not since this table exists.
  seen_at    timestamptz
);
