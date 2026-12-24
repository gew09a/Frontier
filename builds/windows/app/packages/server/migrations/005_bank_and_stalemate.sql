-- The bank, sieges that end undecided, and what a siege has to remember about its week.

alter table sieges
  -- Everything defenders ever pushed, in meter points. Too little of it, and a held town is no victory.
  add column pushed double precision not null default 0 check (pushed between 0 and 1e9),
  -- The stronghold behind the attack has fallen.
  add column cut_off boolean not null default false;
alter table sieges drop constraint sieges_outcome_check;
alter table sieges add constraint sieges_outcome_check check (outcome in ('victory', 'defeat', 'stalemate'));

alter table siege_contributions
  -- The game day (whole number) of the last deed, and the effort of that day: beyond a day's work, deeds count less.
  add column day   integer not null default 0 check (day >= 0),
  add column today double precision not null default 0 check (today between 0 and 1e9);

-- Items in the bank. `bag_pos` is the place in the bag or in the bank, whichever `location` says.
alter table character_items drop constraint character_items_location_check;
alter table character_items add constraint character_items_location_check check (location in ('bag', 'gear', 'bank'));
alter table character_items drop constraint character_items_check;
alter table character_items add constraint character_items_place check ((location = 'gear') = (bag_pos is null));
alter table character_items add constraint character_items_fits check (bag_pos < case location when 'bank' then 48 else 1000 end);
create unique index character_items_one_per_bank_place on character_items (character_id, bag_pos) where location = 'bank';
