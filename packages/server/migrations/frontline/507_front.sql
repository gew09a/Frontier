-- The front that moves (docs/FRONTLINE.md, "The front"): camps by number in the net of the land as it lies. A net with another key is another land, and the
-- front on it begins anew (shared/src/frontline/outposts); nothing is written here where the front does not move (FRONT).
create table front_outposts (
  id         text primary key check (id ~ '^o[0-9]{1,5}$'),
  state      jsonb not null check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);

-- What belongs to all of them, one row: the key of their net, who is on the road between them, what lies in stock, and their clocks.
create table front_net (
  id    boolean primary key default true check (id),
  net   text not null check (length(net) <= 200),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
