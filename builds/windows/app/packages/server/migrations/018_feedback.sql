-- What players have written to the developer. It is only ever read: nothing in the game depends on a row in here. Whose account it was
-- is kept for the limits, and shown nowhere. Name, level, class, place and context are null when somebody sent nothing but the words.
create table feedback (
  id           uuid primary key default gen_random_uuid(),
  at           timestamptz not null default date_trunc('milliseconds', now()),
  account_id   uuid not null references accounts (id) on delete cascade,
  character_id uuid references characters (id) on delete set null,
  kind         text not null check (kind in ('broken', 'wrong', 'idea', 'like')),
  name         text,
  level        integer,
  class_id     text,
  place        text,
  text         text not null check (char_length(text) between 1 and 1000),
  context      jsonb check (jsonb_typeof(context) = 'object'),
  state        text not null default 'new' check (state in ('new', 'seen', 'planned', 'done', 'no'))
);
create index feedback_by_time on feedback (at desc);
create index feedback_by_account on feedback (account_id, at desc);
