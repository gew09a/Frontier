-- Talents, the action bar, and levels up to 50.

alter table characters
  drop constraint characters_level_check,
  add constraint characters_level_check check (level between 1 and 50),
  -- Talent and the points in it. Checked with the rules of the game when it is read: a set that does not
  -- add up (any more) is forgotten, and its points are free again.
  add column talents    jsonb not null default '{}' check (jsonb_typeof(talents) = 'object'),
  -- 24 places, each an ability, a good or null. Null: never arranged, so the usual layout.
  add column action_bar jsonb check (action_bar is null or jsonb_typeof(action_bar) = 'array');
