-- Making things. What a character knows of it: points by trade, the two trades practised now, what has been made at least once, and
-- which veins, trunks and patches have been emptied until when (a date in ms). Checked when it is read (shared/src/crafts/state.ts).
alter table characters
  add column crafts jsonb not null default '{}' check (jsonb_typeof(crafts) = 'object');

-- Who has made a thing, of what, and to what purpose. Null for everything that was found, which is all there has been so far.
alter table character_items
  add column made jsonb check (made is null or jsonb_typeof(made) = 'object');
