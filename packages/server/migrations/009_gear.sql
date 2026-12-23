-- Sixteen places for gear instead of three, armour in three classes, more kinds of weapons, levels up to 50.
--
-- What somebody had is kept to the last point: weapon -> main hand, armor -> chest, trinket -> first trinket. Stats, names,
-- levels and places in bag and bank stay as they are. Such a piece holds more than a new one of its level would, because it
-- was one of three and not one of sixteen. It will be outgrown a little later than others, and nobody is worse off.

alter table characters drop constraint if exists characters_level_check;
alter table characters add constraint characters_level_check check (level between 1 and 50);

alter table character_items
  drop constraint character_items_slot_check,
  drop constraint character_items_rarity_check,
  drop constraint character_items_fits;
drop index character_items_one_per_gear_slot;

alter table character_items
  -- Level needed to wear it.
  add column req        integer,
  -- What it looks like: place/style/palette. Known to shared/src/items/looks.ts.
  add column look       text,
  -- When it becomes somebody's own, and whether it has.
  add column bind       text    not null default 'none',
  add column bound      boolean not null default false,
  -- Made by hand: a key of UNIQUES.
  add column unique_id  text    check (unique_id <> ''),
  -- Where it is worn. `slot` only says what it was made for: a ring does not know its finger.
  add column gear_place text;

update character_items set
  -- As worked out for new items (items/budget.ts), and never more than their owner's level: what one wears, one may wear.
  req = greatest(1, ilvl - case rarity when 'common' then 2 when 'uncommon' then 3 when 'rare' then 4 else 5 end),
  gear_place = case when location = 'gear' then case slot when 'weapon' then 'mainhand' when 'armor' then 'chest' else 'trinket1' end end,
  -- A critical chance was a share. Now it is a rating, which comes to that same share at the level of the item (ratingShare in items/budget.ts).
  stats = case when stats ? 'crit' then jsonb_set(stats, '{crit}', to_jsonb(greatest(1, round((stats ->> 'crit')::numeric * 180 * (0.18 + 0.061 * ilvl))::integer))) else stats end,
  look = case base
    when 'sword'   then 'mainhand/sword_'  || (array['crude/iron', 'plain/bronze', 'fine/steel', 'ornate/silver'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    when 'staff'   then 'mainhand/staff_'  || (array['crude/walnut', 'plain/bronze', 'fine/steel', 'ornate/silver'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    when 'bow'     then 'mainhand/bow_'    || (array['crude/walnut', 'plain/bronze', 'fine/steel', 'ornate/silver'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    when 'plate'   then 'chest/' || (array['scrap/iron', 'footman/iron', 'wardmail/steel', 'banneret/steel'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    when 'robe'    then 'chest/' || (array['rags/russet', 'wayfarer/teal', 'vestment/wine', 'magister/midnight'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    when 'leather' then 'chest/' || (array['hide/walnut', 'trapper/walnut', 'scout/forest', 'stalker/soot'])[1 + (ilvl >= 8)::int + (ilvl >= 16)::int + (ilvl >= 25)::int]
    else 'trinket/jewel/bronze' end,
  slot = case when slot = 'armor' then 'chest' when slot = 'weapon' then case when base = 'staff' then 'twohand' else 'mainhand' end else slot end;

update character_items i set req = c.level from characters c where c.id = i.character_id and i.location = 'gear' and i.req > c.level;

alter table character_items
  alter column req set not null,
  alter column look set not null,
  add constraint character_items_req_check check (req between 1 and 100),
  add constraint character_items_look_check check (look like '%/%/%'),
  add constraint character_items_bind_check check (bind in ('none', 'equip', 'pickup')),
  add constraint character_items_rarity_check check (rarity in ('common', 'uncommon', 'rare', 'epic', 'legendary')),
  add constraint character_items_slot_check check (slot in ('head', 'neck', 'shoulders', 'back', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet', 'finger', 'trinket', 'mainhand', 'offhand', 'twohand')),
  add constraint character_items_worn check ((location = 'gear') = (gear_place is not null)),
  -- The place has to be one the thing can be worn in.
  add constraint character_items_worn_right check (gear_place is null or gear_place = any (case slot when 'finger' then array['finger1', 'finger2'] when 'trinket' then array['trinket1', 'trinket2'] when 'twohand' then array['mainhand'] else array[slot] end)),
  add constraint character_items_fits check (bag_pos < case location when 'bank' then 64 else 1000 end);
create unique index character_items_one_per_gear_place on character_items (character_id, gear_place) where location = 'gear';

-- What had been put away as unreadable stays as it was written, in the old words. It is repaired by hand, if ever.
