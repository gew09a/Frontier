-- No ranks and no deeds any more (docs/FRONTLINE.md, "What one learns"). What somebody has done over here is counted by kind, and what he has been
-- taught or has come upon stands there by name. `learned` is empty for whoever was here before: the game tells him so when he comes in, once, and
-- works out from his quests, his bench and his caches what he has done already (server/src/world/frontline/gear/before.ts).
alter table front_people add column did jsonb not null default '{}' check (jsonb_typeof(did) = 'object');
alter table front_people add column learned text[];
alter table front_people drop column deeds;
-- Deeds stood where experience stands as well, and how good a hand somebody had went by them.
update characters set xp = 0;
update characters set crafts = crafts - 'trades' where crafts is not null and jsonb_typeof(crafts) = 'object';
