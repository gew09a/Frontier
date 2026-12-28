-- One land becomes many (docs/FRONTLINE.md). A node is called <land>.<n> from now on: n0 to n8 of the first land are shore.0 to shore.8, wherever they are written down.

-- In a state the old names stand by themselves between quotes, as a value (where a wagon comes from, over which nodes it goes, who comes for a banner) or as a key (the enemy's troops), and nothing else there looks like one.
alter table front_nodes drop constraint front_nodes_id_check;
update front_nodes set id = 'shore.' || substr(id, 2), state = regexp_replace(state::text, '"n([0-8])"', '"shore.\1"', 'g')::jsonb where id ~ '^n[0-8]$';
alter table front_nodes add constraint front_nodes_id_check check (id ~ '^[a-z][a-z0-9_]*\.[0-9]{1,2}$');
update front_convoys set state = regexp_replace(state::text, '"n([0-8])"', '"shore.\1"', 'g')::jsonb;
update front_history set node = 'shore.' || substr(node, 2) where node ~ '^n[0-8]$';
update front_land set budget = regexp_replace(budget::text, '"n([0-8])"', '"shore.\1"', 'g')::jsonb;

-- What concerns one land as a whole: how awake it is, and since when its main place is ours. The row of front_land is the theatre: its clock, the enemy's troops, the next number for a convoy.
create table front_lands (
  id    text primary key check (id ~ '^[a-z][a-z0-9_]*$'),
  state jsonb not null check (jsonb_typeof(state) = 'object')
);
insert into front_lands (id, state) select 'shore', jsonb_build_object('alert', alert, 'wonAt', coalesce(more -> 'wonAt', 'null'::jsonb)) from front_land;
update front_land set more = more - 'wonAt';
alter table front_land drop column alert;
