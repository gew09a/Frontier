# How to write a region

A region is data: a folder of plain TypeScript objects with short names. You write who lives there, what they
want and what stands in the way. The framework (`packages/shared/src/realm/`) finds the ground for it, lays out
the towns, works out the numbers, puts everything into cells for the server and the client, and tells you what
is wrong. You never write a coordinate, a hit point or an amount of experience.

The model to copy is Hollowdown: `packages/shared/src/realm/regions/hollowdown/`.

## In short

1. `npx tsx scripts/realm/sites.ts <region>`: what the land has there. `npx tsx scripts/realm/map.ts <region> /tmp/w-logs/<you>/map.png`: look at it (Read tool).
2. Make `packages/shared/src/realm/regions/<region>/` with `index.ts`, `places.ts`, `enemies.ts`, `people.ts`, `things.ts`, `tasks.ts`, and `tales/*.ts` (one file per strand, each under 500 lines).
3. Add your region to `packages/shared/src/realm/books.ts`: one import, one entry in `BOOKS`. That is the only line outside your folder you touch. (The test runs over all of `BOOKS`, so there is nothing to add there.)
4. `npx tsx scripts/realm/check.ts <region> --draft` as often as you like; without `--draft` when you think you are done. Zero errors, and every hint read.
5. Draw the map again, once as a whole and once for each hub: `map.ts <region> out.png <hub> 220`. Look at it hard.
6. `npx tsx scripts/realm/bake.ts <region>` writes down where everything stands (`shared/assets/realm/<region>.json`; commit it). Again after every change to hubs, areas, camps, people, things or the land, not after changes to texts. A file that is out of date does no harm: the plan is then worked out at the start, which takes a second or two. The same script writes `shared/assets/realm/spots/<region>.json`: where one is met on the ways (`server/src/world/realm/pieces/lay.ts`). That is seconds for each country at every start, and players wait through every start, so it has to be baked too; `--check` says whether it is.
7. `npx vitest run packages/server/test/realm.test.ts -t <region>`: somebody plays it from the first quest to the last, with the messages a client sends, going where the arrow points. What it says is wrong would be wrong for a player.

Everything heavy goes through `/tmp/bin/heavy`. The check takes about three seconds. It judges your region alone; a written neighbour's enemies count only where they stand too close to your people and to where the dead wake up.

Playing it yourself: `START_ZONE=continent npm run dev`, then `/goto <site or region>` in the chat. F talks, reads, works on things and uses what a quest gave one; L is the log, M the map.

**What a finished region has:** 3 hubs or more, 10 areas or more, 30 tales, 15 kinds of enemies, 6 named foes, 2 rare ones, 8 tasks on boards, 4 merchants, a trainer, an inn, a stable, at least one tale for a group, and a tale for every level of its band. The check insists on this.

## Names

Inside your files things have short names: `wolf`, `mill`, `agnes`. The framework makes `hollowdown:wolf` out of them, and `tale:hollowdown:headcount`. A name you have not defined yourself means one from the shared books (an enemy ability `e_rend`, a good `potion`, spoils `wolf`). Short names are `small_letters_and_underscores`, at most 24 characters.

Once your region is merged its ids are in people's saved games: do not rename tales after that.

## The voice

Read `tales/roads.ts` and `data/tales.ts` before you write a word. Then:

- Somebody says it, to one person, standing somewhere. They talk about the thing in front of them, not about history. Two or three short paragraphs. Where to go comes last, in passing.
- Short, concrete, dry, humane. The joke costs the speaker something. What hurts is said sideways, once, and left alone.
- No lore, no prophecy, no "ancient evil", no "brave adventurer", no capitals for importance. Nobody explains what the player can see.
- `text` is the asking, `wait` one or two sentences while it is under way, `done` is what they say when it is over, and it should turn something: a fact that changes what came before, a small kindness, a bill.
- Every person wants something of their own, besides what they ask for.
- `\n\n` between paragraphs. No long dashes, no three dots, no curly quotes, exclamation marks almost never. The check finds these, and names that belong to other games. Everything has to be yours.
- A strand has an end that changes the beginning. A region has one question, and its strands answer it from different sides. Hollowdown's: what does the river bring down, and why.
- People remember: give them `after` lines for the tales that would change them.

At most: text 640 characters, wait 170, done 480, a line 170, names and labels 34, blurbs 110.

Whether somebody can follow it is a question of its own, with a page of its own: `words.md`. Read it before you hand in texts.

## Places

### Saying where: `At`

`by('town')` by a site, a hub or an area. A site is named by its id (`drowned_abbey`) or by kind and number (`village#2`, `ruin#1`, `camp#3`, `landmark#2`); `sites.ts` lists them. Hubs and areas are named as you named them; the order does not matter, a circle is reported.

    by('town')                                         there
    by('mill', 'ne', 300)                              300 m north-east of it
    by('mill', 'ne', 300, { want: 'shore' })           near there, at the water
    between('town', 'abbey', 0.4)                      40 % of the way
    between('town', 'abbey', 0.4, { aside: -120 })     and 120 m to the left of it
    by('mill', { want: ['high', 'open'], within: 200 })   the best such spot within 200 m

`want`: `shore` (dry, water close by), `shallows`, `road` (beside one), `offroad`, `wood`, `open`, `high`, `low`, `flat`, or the name of a biome. The first counts most, and near is better than far.

If the land moves, everything moves with it. So: put your hubs on sites, your areas on landmarks, ruins and camps or relative to hubs, and keep neighbours 350 m apart or more.

### Hubs

    wethercross: {
      name: 'Wethercross', blurb: 'Two roads, one stone sheep, and a market every day there is something left to sell.',
      kind: 'town', at: by('hollowdown_town'), wall: 'palisade', guards: 6, villagers: 9,
      build: ['well', 'statue', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'smithy', 'cottage*9', 'field*4'],
    }

`kind`: `city` (about 100 m from the middle to the edge), `town` (60), `village` (40), `camp` (18). The generator builds along the road that passes, or along a lane of its own, the first in your list nearest to the middle. `cottage*5` is five of them. Lamps, barrels, log piles, signposts and flower beds come by themselves. `wall`: `palisade`, `stone_wall`, `fence`, `hedge`, with a gate wherever a road goes through.

On the square: `well fountain statue notice_board market waystone campfire banner gibbet`. Along the streets: `inn store smithy armory chapel guildhall storehouse longhouse townhouse cottage lodge mage_tower tent keep watchtower round_tower mine_entrance weapon_rack training_dummy archery_butt cart barrels crates log_pile` and anything else in `FOOTPRINTS` (shared/src/frontier/layout.ts). Outside among the fields: `field barn windmill haystack scarecrow crypt gravestone burrow_hut`. At the water, if there is any: `dock rowboat fish_rack`. A `storehouse` is a bank.

A `city` has streets of its own: small squares in the gaps the land's roads leave, some near and some far, crooked streets from one to the next, and alleys off those. The great square takes the first of each kind (and three markets); the next `market`, `well` or `banner` goes to the small ones, and so does the second smithy, store or inn. People can stand `by: 'quarter'`, `'quarter#2'`, `'quarter#3'`. Name what matters, 25 to 50 buildings; rows of houses fill the rest up to about ninety roofs by themselves, closer together than in a town.

Walls (`walls.ts`) run from one back yard to the next: straight pieces and real corners, in where nobody lives, a little out where the ground is better, square across a road at its gate. Barns and fields come after the wall and stay outside. No place is a circle, and none grows the same way on every side. To see all hubs side by side: `scripts/realm/hubs.ts <file.png> [region,region]`.

A hub that stands right on a site gives it its name. One that lies some way from it (`by('town', 's', 500)`) is a place of its own, with a waystone of its own.

### Areas

    osiers: {
      name: 'The Osiers', blurb: 'Willow beds, cut every winter for baskets. This winter nobody went in.', levels: [10, 11],
      at: by('staithe', 's', 410, { want: ['shore', 'low'] }), r: 170, every: 38,
      packs: [{ who: ['bogling', 'croaker'], share: 3 }, { who: ['unclaimed'], share: 2, want: 'shore' }],
    }

`r` is metres from the middle to the edge, more or less: no area is a circle, each gets a ragged, stretched outline of its own (`long: 1.6, turn: 'ne'` to decide it yourself). 140 to 240 is right; Briarvale's are 60 to 80. A pack is one group that fights together; `share` is its odds against the others; `levels` are the area's unless you say otherwise, higher toward the middle. `every` is metres between groups: 38 is busy, 46 is roomy, below 34 is Briarvale. `levels: null` is an area without enemies.

`wild` is what roams between the areas. Its level follows from the areas around.

### What a place is made of

    long_hedges: { …, grounds: ['hedge_lane*5', 'farm', 'toll', 'fields*3', 'burnt_farm*2', 'burnt_hamlet', 'wall_run'] }

`grounds` says what stands in an area besides its camps, most important first, as `build` does for a hub. Each is forty to a hundred metres of ground that belongs together: a yard with its house, barn and fields; a lane between hedges; a burial ground with a gate. The framework looks for the spot where the most of it can stand, fills the emptiest part of the area first, treads tracks from one to the next with what is left of a hedge or a wall beside them, and puts small remains in between. As soon as one area of a region has `grounds`, all areas of the region spread to about 1.3 times their `r`, as far as hubs, holds, water and cliffs allow; what you have placed yourself stays exactly where it was. Eight to twelve for an area of `r` 180 is right. On steep ground take what does not need level floor: `tor`, `cairns`, `posts`, `bone_field`, `wall_run`.

There are 48, in `grounds.ts`: `farm`, `burnt_farm`, `hamlet`, `burnt_hamlet`, `fields`, `hedge_lane`, `mill`, `sheepfold`, `wall_run`, `tor`, `stone_row`, `burial`, `paupers`, `gallows_row`, `chapel_ruin`, `boats`, `wreck_line`, `withies`, `toll`, `robbers`, `den`, `battle`, `stilts`, `posts`, `peat_cut`, `hurdles`, `dead_wood`, `wood_yard`, `windfall`, `charcoal`, `grove`, `broch`, `cairns`, `diggings`, `clan_camp`, `war_camp`, `convoy`, `travellers`, `parade`, `beacon`, `yurts`, `tomb_row`, `temple_ruin`, `ice_ruin`, `waiting_rows`, `lamp_row`, `foundry`, `bone_field`. Houses, walls and what stands in a yard follow the country (`HOMES` in the same file). Whoever lives in the area camps in about four of five of them.

What makes one place different from the next is said by three more words of an area (see all of `hollowdown/places.ts`):

    long_hedges: { …, heart: 'hedge_maze', growth: { along: 'hawthorn', about: [['fieldelm', 26]] } }
    white_ewe: { …, heart: 'offerings', figure: { of: 'ewe', top: 'w', drawn: 2.4 }, growth: { about: [['menhir', 7, 'high'], ['hawthorn', 12, 'low']] } }

- `heart`: the one thing the place is known for and nobody else has, eighty to a hundred metres of it, laid by hand in `hearts/<country>.ts` and put down first, near the middle. What the blurb promises stands here. The wood keeps eleven metres away from it, or as many as `open` says, so that one sees it from outside. A new one is written like a ground: pieces round a middle, `gates` where a track comes in, `crew` where the enemies stand, `trees` that somebody has planted, `spot` where one puts one's hand on what there is to do. That is a find of the kind `heart` (docs/finds.md) and wants a text in `finds/lore/<region>.ts` with `place`: every heart has one, finds.test.ts holds it.
- **The large thing in it** (all places of all countries but Briarvale have one). It stands in the middle, is taken from what the texts already say about the place, and one knows from the road by it where one is. Four lines and a model:
  1. `realm/wonders/kinds.ts`: its footprint, `trod` (metres of beaten ground), `over` (how far its arms reach overhead), `looks` (how many models there are of it, a whole number). To make a round thing larger give its piece a scale; a box or a gate grows in width alone by that, so it gets `grow` in its row, and the metres in the row are those it has afterwards.
  2. `realm/wonders/<country>.ts`: under the name of the heart, where it stands: `pieces: () => [[kind, right, before, yaw, scale, look]]`, and the floor before it. It is laid over the plan when the land is there and is not baked.
  3. `seat` in the heart's layout: `[[right, before, radius]]`, the ground kept for it. The plan only takes a spot where the seat is level, dry and off the roads, the way from the gate is dry and no bank, and from the gate one sees the upper half of the large thing over the ground between. What of the layout lies in the seat is left out by itself. Keep camps (`crew`), tents and boards out of the line from the gate to it. `faces: 'falls'`: behind it, seen from the gate, there is to be a waterfall.
  4. The model in `client/src/render/env/kit/wonders/<country>.ts`, `(look, detail) => Prop`, detail 1 being what one sees from 70 to 170 m on. All models of a country are one draw call. Under 11,500 triangles close by, 1,800 from afar. It is seen as far as 45 times its height, so what a whole country is known by has to be 30 m and more, stout and not thin, and stands in `CLEAR` in the kit's `index.ts`: the share of the haze that does not reach it. Cloth and hulls that are drawn from both sides need nothing special (`grown.ts` parts the sides).
  Mass that sticks out of the footprint at the height of a person gets round blocks in `realm/wonders/limbs.ts`. `client/test/wonder-models.test.ts` says which thing needs them, and holds the rest of this list.
  Among trees of 20 m a thing of 9 m is not seen, and green on green neither: look at it from its gate in the client, not only by itself.
- `growth`: trees and stones. `along`: a row beside every track. `about`: so many of a kind, in groups of three to six, where that kind likes to stand (`high`, `low`, `shore`). They are planted in the plan, so everybody runs into the same tree.
- `figure`: a picture cut into the turf of a slope (`figures.ts`, strokes in metres), its middle where the place has its own. `top` is where the ground rises, `drawn` how much longer than it is meant to look, since one sees it from below (1.6 to 2.4): give it a hillside of 0.25 and more that looks at where people come from, or nobody ever sees it (`npx tsx scripts/realm/figure.ts` says from how many places one does). Nothing grows or stands on it, the wood stays out of a fan of 290 m before it, and the heart of the place lies where one looks at it. One on the whole land so far; a second needs the client to choose the nearer one (`env/continent/realm.ts`).

`npx tsx scripts/realm/views.ts <region> <kind@area:metres>` says where to stand to see one well.

`wild` takes three more besides `packs`:

- `grounds`: the same for the country between the areas, thinly, most of it in sight of a road.
- `landmarks`: tall grounds (`mill`, `broch`, `beacon`, `chapel_ruin`), each put up where the longest piece of road sees nothing one could steer by. `npx tsx scripts/realm/landmarks.ts <region> --list` says from how many stops of the road one sees something tall; over 90 % is good.
- `calm`: so many of a hundred packs that would attack let people pass instead, on top of those that do so everywhere. For countries where one is pulled more than four times a minute.

`lanes` (beside `wild`) are cart tracks between two hubs that no road of the land joins: `[{ from: 'wethercross', to: 'staithe' }]`, or from a hub `to: 'road'`, the nearest one on foot. The land itself is frozen; the way is looked for (`lanes.ts`) from gate to gate, round water, holds and steep ground, trodden, kept free, and drawn on the map. No group stands within 12 m of it, and nobody attacks who stands within 24 m.

**The world can be played alone.** One fight is one of them, or up to three of a `swarm` (`fightsOf` in `archetypes.ts`): two of one's own level are more than any class is a match for from level eleven on. You write groups as you like to see them, and the framework takes care of it (`alone.ts`, `cell.ts`, `open.ts`):

- In the open a pack stands there as you wrote it while it lets people pass, and nobody in it minds what happens to a neighbour. If it attacks, it is one of them.
- A camp of two comes apart: one sits by the fire, the other keeps watch 19 m and more away. So do the guards of somebody with a name (28 m), and the second of a patrol comes from the other end.
- A camp of three and more stays together: that is for two. A quest for something that lies only there gets `hard` by itself. But if any quest sends somebody there alone after just these people, they stand one by one as well.
- Whoever calls for help does so against two and more (`minFoes: 2`, unless you say otherwise). To somebody alone one of every wave comes, and at a find one after the other.

It happens when a plan is unpacked, so a plan that was baked before the rule gives the same world. `packages/server/test/openAlone.test.ts` watches over it, and `docs/alone.md` has what it did for the thirteen countries it was made for.

Two groups that attack keep 17 m apart, and 24 m where one of them is a camp (`ONE_FIGHT` in `cell.ts`). And whoever is five levels stronger than a neighbouring country's place lets people pass within 70 m of it (`borders.ts`).

`entry` (beside `wild`) names the way newcomers take: `[{ from: 'milestone', to: 'wethercross' }]`, from a hub of your own or from the neighbour whose road comes in, to the first houses. Within 120 m of it nobody is stronger than the country begins, within 240 m one level more at most, and nobody attacks who stands within 24 m of the way itself. Camps whose people begin stronger than that are given to somebody weaker from the same area; who has a name keeps their strength. So does, from 120 m on, any kind that a tale sends people to this very area for, and it lets everybody pass. `npx tsx scripts/realm/entries.ts [region]` says who stands there; open.test.ts holds it for every country.

### Camps, named foes, rare ones, patrols

    camps: [{ area: 'long_hedges', look: 'bandits', n: 4, who: ['tollman', 'tollman', 'archer'], things: { toll_chest: 2 } }]

A camp is a set piece with somebody at home and things lying about. Without `who` it is only there. `at` gives the first one a place; its `want` holds for all of them. Looks:
`bare fire tents bandits graves barrow ruin farm fold nest warrens dig wreck stones shrine jetty gallows cart watch horde`, or your own list of pieces `[kind, metres right, metres before, turn, size]`.

    named: [{ enemy: 'grey_nan', level: 10, area: 'sheepwalks', look: 'nest', guards: ['wolf'] },
            { enemy: 'tethera', level: 9, area: 'sheepwalks', places: 4 }]

With `places` it is a rare one: it turns up at one of so many spots, 25 minutes apart, and no tale asks for it.

    patrols: [{ who: ['walker', 'walker'], level: 13, from: 'abbey_water', to: 'old_bed' }]

## Enemies

    down_wolf: { name: 'Down Wolf', kind: 'swift', level: 8, body: 'wolf', tint: ['#d9d6c6', 0.22], abilities: ['e_hamstring'], carries: 'wolf' }

You say how it fights; the numbers follow (`archetypes.ts`, measured with `tests/bots/realmBalance.ts`: one of them lasts 6 to 9 seconds for somebody of its level).

| `kind` | |
|---|---|
| `fighter` | plain, in melee |
| `swift` | quick and thin, comes with friends |
| `brute` | slow, hits like a door |
| `archer`, `caster` | keep their distance |
| `swarm` | a third of anybody else; three or four of them to a pack |

`rank`: nothing for ordinary ones, `elite` (a serious fight alone), `champion` (named foes: a friend, or two levels more). `boss` is for dungeons and the open world's worst. `level` is the lowest it appears at. `hide`: `bare leather mail stone`. `school`: what its blows are made of, physical if left out. `tough: 1.2` and `fierce: 0.9` bend health and damage; leave them alone unless you know why. `scale` 1 is the size of the body as made; champions 1.3 to 2.

`body` is a name in the character registry. Today: `boar wolf greymaw bear bogling bogling_caller mudwallow burrowkin fusetosser tallowick spinner spiderling silkmother cutthroat poacher rusk skeleton wight barrow_guard hollow_king skirmisher cultist brute champion cinderling`. New ones: `docs/beasts.md` (the dead, dragons, birds) and `docs/monsters.md` (giants, elementals, lizardfolk, beasts of the desert and the cold). Use the name you want even if it is not there yet: until it is, something fitting stands in. Thirty kinds from ten bodies is fine, with `tint` and `scale`.

### What they can do

Two abilities for ordinary ones, three or four for champions. Every ability asks for one answer, and a kind should be recognisable by it.

| Answer | Shared abilities |
|---|---|
| step out of the circle | `e_pounce e_dive e_ground_slam e_hurl_rock e_geyser e_grave_grasp e_drag_down e_rockfall e_sweep_round e_thunderclap e_net` |
| step out of the cone or the line | `e_maul_swipe e_bone_cleave e_heavy_blow e_sweeping_blade e_venom_spray e_mudwave e_fire_breath e_rot_breath e_screech e_piercing_shot e_trample e_sabre_rush` |
| keep moving, several circles | `e_cinderfall e_keg_rain e_eruption e_volley_fire e_dread` |
| go in close, or far away (rings) | `e_kings_ring e_frost_ring` |
| interrupt it | `e_ash_bolt e_dread_bolt e_brine_bolt e_grave_bolt e_web_shot e_firebolt e_frost_shard e_spark e_shadow_bolt e_mend e_wail e_screech` |
| shrug it off, but notice | `e_lunge e_hamstring e_boar_charge e_bog_leap e_leap_at e_candle_flick e_venom_bite e_dirty_cut e_rend e_loose e_rock_toss e_hook` |
| hurry up | `e_rally` (below half health), and calling for friends |

Your own: `abilities` in the region, in the shape of `AbilityDraft` (see `realm/abilities.ts`, and `call(...)` in Hollowdown's `enemies.ts` for summoning). They get effects and sounds by their school and tier; one made out of a shared ability (`{ ...REALM_ABILITIES.e_rend, name: '...' }`) looks and sounds like that one.

### What they carry

`carries` names spoils: `none boar wolf bear bogling burrowkin spider bandit undead raider chief` or your own: `spoils: { flock: { coins: 'none', goods: [['wool', 0.6]] } }`, with `coins` `none some more many`. Champions carry `chief`. Gear drops by itself: people carry some, animals next to nothing, elites and champions something worth having (`loot: 'greymaw'` names another table of `shared/src/items/tables.ts`, for a foe with things of its own). Your own goods: `goods: { wool: { name: 'Greasy Wool', kind: 'junk', desc: 'It wants washing. So do you now.', worth: 26 } }`. Worth for junk: about 3 to 4 times the level. Food for your levels: copy `pasty` and `smoked_eel`.

## People

    joan: { name: 'Joan Keel', title: 'Ferrywoman', look: 'folk_fisher', at: 'staithe', by: 'dock',
            lines: ['A penny over, a penny back. Some come only the one way now, and they don\'t pay.'],
            after: { ferryman: ['I kept his pole. It\'s too long for me. I\'ll get used to it.'] } }

`at` a hub or an area. In a hub `by` is the door they stand at (`inn`, `cottage#2`, `dock`), `square` or `gate`. Outside: `spot: by(...)` and `camp: 'jetty'` for what they have around them; nothing hostile comes near them, and one wakes up there after dying. Two or three `lines`, said when there is nothing to be done.

What they are there for: `vendor: 'arms'`, `trainer: 'warrior' | 'mage' | 'ranger' | 'all'`, `inn: true`, `stable: true` (coaches between all stables one has been to), `board: true` (a board, not a person: look `quest_board`, `by: 'notice_board'`; it takes the place of the board in `build`).

Looks: `folk_reeve folk_sergeant folk_knight folk_magister folk_huntress folk_smith folk_armorer folk_innkeeper folk_grocer folk_priestess folk_child folk_farmer folk_farmwife folk_trapper folk_fisher folk_miner folk_warden folk_corporal folk_monk folk_peddler folk_carter`, and the peoples in `docs/monsters.md`.

Merchants: `vendors: { arms: { title: 'Cutler and Daughter', goods: ['potion'], racks: [{ slots: ['weapon', 'offhand'], ilvl: 10, rarity: 'uncommon' }] } }`. Every town sells food, draughts and gear for its levels, common ones every third level and a few uncommon ones at the top.

## Things

    mill_grate: { name: 'Choked Grate', verb: 'Clear the grate', doing: 'Pulling it free', look: 'fishing_net', area: 'millrace', n: 7, want: 'shore' }

`n` of them lie in the area (fewer or none if camps have them: `things: { mill_grate: 2 }`). At least two more than a tale asks for. `verb` is on the key prompt, `doing` over the bar, `ms` how long (1600), `back` seconds until it is there again (25). Looks: `seed_sack lost_hen wolf_snare fishing_net powder_keg moonpetal egg_sac stolen_crate restless_grave supply_crate storehouse_chest sheep tally_post`.

## Tales

    grey_nan: {
      level: 10, name: 'Grey Nan', giver: 'rosamund', after: ['dogs_wont'], hard: true, weight: 1.6,
      text: '...', wait: '...', done: '...',
      goals: [[use('mutton', 3, 'Mutton laid out', 'sheepwalks')], [kill('grey_nan', 1, 'Grey Nan slain', 'sheepwalks')]],
      pay: { gear: ['weapon', 'trinket'], rarity: 'rare' },
    }

`ender` is whoever wants to hear of it, the giver if left out. `after`: what must be done first. `minLevel` is one below `level` unless you say otherwise: nobody is sent above himself, and so everybody is told things in the order of the levels. `hard`: better not alone. A quest with a hold of the Host in it is always `hard`, and nobody is offered it below its level. `group: 3`: meant for so many. `classId: 'mage'`: only for them.

### The thread

A country has one thread that leads through it, from the first person one meets to the last place, in the order of the levels, told in its own way: `page: 1`, `page: 2` on the tales that make it, and `thread: 'The light in the south, night {n} of {of}'` on the region, which stands over each of them in the talk window. Briarvale's is the book of the bounds.

- A page comes `after` the page before it and after the work of the place that nobody should walk past. The arrow leads to whoever has the next one, wherever he is, as soon as nothing in the log is nearer. So let the person at the *new* place give it (then somebody who begins further on is never sent back to a place below him), and let the end of the page before say who that is.
- Whoever comes at fourteen begins on the page for fourteen: pages two levels below him, and work that he has outgrown, fall away by themselves. Only the first and the last page never grow old: the first says what it is about, the last names the next country and sends one there. Every page has to make sense to somebody who has not read the one before.
- Pages are for everybody: no class, no group, nothing inside a dungeon. The check says when a number is missing, when it goes downhill, or when a page does not wait for the one before. `packages/shared/test/thread.test.ts` follows it from both ends of the country.

### Goals

| | |
|---|---|
| `see('Speak with Joan')` | nothing but going to the `ender` |
| `ask('tully', 'Ask Josse Tully', 'What he answers.')` | somebody on the way, who says something |
| `kill(['wolf'], 8, 'Wolves slain', 'sheepwalks')` | 6 to 12; 1 for named, 1 to 4 for elites |
| `collect('tollman', 6, 'Toll tokens', 'long_hedges', 0.5)` | off the dead; the last is the chance |
| `use('mill_grate', 5, 'Grates cleared', 'millrace')` | things |
| `explore('wether_tor', 'The top of the Tor', { at: by('wether_tor', { want: 'high' }), r: 26 })` | be there |
| `useOn('Bag of Salt', 'Salting it', 'dead', ['ghoul'], 7, 'Ghouls salted', 'gallows_rise')` | a tool on an enemy that is `'dead'`, or `'weak'` (below a third of its health) |
| `defend('ferry_bell', [['dead', 'dead'], ['dead', 'pilgrim']], 11, 'The landing held', 'osiers')` | working on the thing brings waves, and one has to stand there. To somebody alone one of each wave comes, the strongest or each time another, and the next wave waits a little while he is hurt; to two and more come all who are written down, and at least one for each of them. So write a wave as you want it for two |
| `escort('perkin', 'town', [['tollman'], ['tollman', 'archer']], 8, 'Perkin brought home', 'What he says when he is there.')` | somebody walks, and is set upon as often as there are waves |

A list of goals counts all at once. A list of lists is stages: the second begins when the first is done. `kill('abbot', 1, 'The Abbot laid to rest', 'abbey_water', { inside: 'drowned_abbey' })` is about somebody in a dungeon; the area is where one goes in. As long as there is no zone of that name, the quest is not offered, nor anything that comes after it; the check says which ones that are. So let no more than a handful hang on a dungeon.

One of several is enough: `...either('lamps', { out: use('lamp', 4, 'Lamps put out', 'bend'), left: ask('nib', 'Leave them burning', 'What she says to that.', 'I have left them.') })`. What one has decided is remembered under its name; `ends: { left: { done: '…' } }` is what the quest says then instead of `done`, and a goal with `given: 'left'` is only for whoever decided so. The last word of `ask` is one's own, on a button.

Label: what stands in the log with a number behind it. "Wolves slain", not "Kill 8 wolves".

### What makes a good set

At most 15 in a hundred may be nothing but killing, and never two of those in a row; the check counts. Of thirty: about 4 kill, 5 or 6 collect, 9 things, 4 errands and visits, 2 or 3 useOn, 1 or 2 defend, 1 or 2 escort, 2 or 3 explore, 5 or 6 named foes at the ends of strands. Mix within a tale. Send people to one place for two or three tales at once. Nobody walks more than 950 m on foot in one go without a reason.

### Pay

Experience and coin follow from the level and `weight`: 1 for an ordinary tale, 0.4 for an errand, 1.6 to 1.8 for a named foe, 2.4 for the end of a region. Gear: `pay: { gear: 'chest' }` or a choice of two to four places, `rarity` `uncommon` unless you say otherwise, `rare` for `hard` ones, `epic` only for the last. Item level is the tale's, one more when hard. Places: `weapon offhand head neck shoulders back chest wrists hands waist legs feet ring trinket`; go round, so that a player who does everything is dressed once by the end. `goods: { potion: 2 }` instead or besides.

### Tasks

    t_bars: { board: 'market_board', level: 9, name: 'Wanted: Fewer Bars', text: '...', wait: '...', done: '...', goals: [use('toll_bar', 4, ...)], weight: 0.7 }

Work that is posted again after 20 minutes (`every`). It never pays in gear. This is what keeps people about a place, and people about a place are what makes it grow, so give every hub a board with three or four, and hide some behind `after`. Nobody talks: the board does.

## What the check says

`name:` something is called that does not exist. `place:` no room, or no such ground: move it, make it smaller, ask for fewer. `ground:` out of reach on foot, areas on top of each other, enemies too close to people. `level:` outside the band. `tale:` more asked for than there is: raise `n`, `share` or the camps, or ask for less. `way:` too far on foot. `chain:` waits for itself, or two dull ones in a row. `pay:` too good. `text:` too long, a dash, a word that is taken. `size:` not finished.

## A small one, complete

```ts
// packages/shared/src/realm/regions/skerrow/index.ts
import { by, kill, region, use } from '../../author.ts';

export const SKERROW = region({
  id: 'skerrow',
  hubs: {
    haven: { name: 'Gannet Haven', blurb: 'Every roof has a rope over it, and every rope has a stone.', kind: 'town', at: by('skerrow_town'), build: ['well', 'notice_board', 'inn', 'store', 'cottage*8', 'dock*2', 'fish_rack*3'], guards: 2, villagers: 5 },
  },
  areas: {
    wrack: { name: 'The Wrack Line', blurb: 'What the sea did not want either.', levels: [16, 17], at: by('haven', 'n', 420, { want: 'shore' }), r: 170, packs: [{ who: ['crab'], share: 3 }, { who: ['crab', 'crab'] }] },
  },
  wild: { packs: [{ who: ['crab'], want: 'shore' }] },
  camps: [{ area: 'wrack', look: 'wreck', n: 4, who: ['crab', 'crab'], things: { rum: 2 } }],
  people: {
    isa: { name: 'Isa Rowan', title: 'Harbour Widow', look: 'folk_fisher', at: 'haven', by: 'dock', lines: ['I count the sails out and I count them in. It\'s not hard. It\'s two.'], after: { rum: ['He\'d have liked you. He liked anybody who came back.'] } },
    board: { name: 'Net Shed', title: 'Work in Gannet Haven', look: 'quest_board', at: 'haven', by: 'notice_board', board: true, lines: ['Written on a door, because the paper kept leaving.'] },
  },
  things: { rum: { name: 'Stranded Keg', verb: 'Roll it out', doing: 'Rolling it out', look: 'powder_keg', area: 'wrack' } },
  enemies: { crab: { name: 'Wrack Crab', kind: 'brute', level: 16, body: 'boat_crab', scale: 0.7, abilities: ['e_sweep_round'], hide: 'stone', carries: 'none' } },
  tales: {
    rum: {
      level: 16, name: 'His Share', giver: 'isa',
      text: 'My man\'s boat came in on the Wrack Line, in pieces, over about a week. He had six kegs aboard. Half were his.\n\nI don\'t drink. I\'d like them all the same. North, along the shingle.',
      wait: 'They\'ve his mark on. A fish with a hat.',
      done: 'That\'s them. I\'ll put them where he sat.\n\nThey\'re empty, you know. You could have said. Well, you carried them as if they weren\'t.',
      goals: [use('rum', 5, 'Kegs brought in', 'wrack')], pay: { gear: ['hands', 'waist'] },
    },
  },
  tasks: { t_crabs: { board: 'board', level: 16, name: 'Fewer Legs', text: 'They have found out about the drying racks. Eight fewer, please.', wait: 'Mind the big claw. Mind both.', done: 'Paid in coin, and one crab.', goals: [kill('crab', 8, 'Wrack crabs slain', 'wrack')], weight: 0.8 } },
});
```

## What the player sees of it, without your doing anything

- **Pictures.** Bodies come from the registry, tinted and scaled as you say. Goods get one of forty pictures by their name (`client/src/ui/logic/goodArt.ts`: "Eel Pie" a bowl, "Torn Letter" a letter), merchants a sign by what they sell, enemies a face by their body, places one by hub kind, camp or wood. If yours comes out silly, add a word there.
- **Marks** over heads, on the round map and on the map of the land; from afar one for a whole town.
- **The map** (M) draws an area with the outline its rules use once somebody has been there, and lights it up while a quest is about it.
- **The log** (L) has every quest by country, with your text, and room for five at the edge of the screen. Later stages stay hidden until their turn.
- **Escort and defend** say how they stand in the tracker. A `useOn` tool is offered on F when an enemy is ready for it.

**The arrow leads along the ways.** The arrow of the task list, the mark on the compass and the one at the rim of the small map point at the next bend of the road or track, not at the place itself, and the metres are those of the way; the next stretch of it is dotted on the small map. It goes by whatever is trodden (roads, `lanes`, the tracks between your grounds, the streets and gates of a town, baskets on a line), across a meadow where that is shorter by far, round what is steep, deep or walled, past the holds of the Host, and round every place whose `levels` begin two or more above the player's. So a place that nobody should go through on his way to another needs a track on one side of it, and `levels` that say what it is. Client `ui/logic/route/`: `grounds.ts` writes the country onto a sheet of squares (8 m; Briarvale 4 m), `search.ts` finds the way (3 ms for most, in slices), `guide.ts` says which way to point; `client/test/route.test.ts` walks behind it.

## How it works, for whoever extends it

| File | |
|---|---|
| `draft.ts` | what an author may write; `author.ts` makes the game's tables of it |
| `archetypes.ts`, `abilities.ts`, `rewards.ts` | numbers of enemies, shared abilities, the one door to gear |
| `ground.ts`, `outline.ts`, `ways.ts` | questions to the land: sites, wishes, outlines, roads |
| `hubs.ts`, `camps.ts` | layouts |
| `grow.ts`, `grounds.ts`, `filling.ts`, `remains.ts`, `landmarks.ts` | larger places: how far an area spreads, what it is made of, how that is laid and joined by tracks, small remains, what is tall and from where one sees it |
| `grounds/` | grounds that belong to one kind of country: `downs.ts` Hollowdown, `fens.ts` the Sallowfen, `oldwood.ts` the Elderwood, `crown.ts` Dawnreach and the Highmarch. No ground stands in more than 45 of a hundred places of a country (`landWays.test.ts`) |
| `approach.ts` | how one gets there: from every place a trodden track to the next road, from place to place where it would mostly be grass, and from every camp or village without a road a track that is on the map as well (a footpath, and not on the map, where the rock rises in ledges and one has to jump: Climbers' Rest, the rod camp, Ballast). A camp that moves on says so in its draft: `roving: true` |
| `homestead.ts` | what lies between the things: crofts behind hurdles, wood at the wall, orchards at barns, brambles in ruins, a trodden path to each door |
| `arrivals.ts` | the first 400 m of a country behind each border, and 200 m of the open country before each town: what marks the border (`MANNERS`), and what stands along the road from there. The tracks of `approach.ts` are lined by the same hand. `scripts/sense/arrivals.ts --list` says what a traveller meets, and where a road is bare |
| `sense.ts` | common sense, last of all: nothing in a road, a track or anything else, boats on water, rivers that come out of something, nothing on a slope that would not bear it. How much room a kind takes is measured (`scripts/sense/cover.ts`, again whenever a model has grown); `scripts/sense/land.ts --list [country] [rule]` looks at what is drawn and says what is wrong where |
| `quiet.ts` | the room along roads that enemies keep out of |
| `open.ts` | the second layer of enemies: an even grid of 38 m over all ground, for every spot that has nobody within 21 m. Its camps are numbered from `OPEN_CAMPS` on |
| `plan.ts` | a region put on the land, once, always the same |
| `bake.ts` | the same written down; believed only while land and draft still say what they said then. `PLAN_VERSION` goes up when a layout rule changes, `GROUNDS_VERSION` when growing, grounds, tracks or landmarks do. The finds are part of the key: bake and `scripts/finds/lay.ts` take turns until neither changes anything, usually twice (the second run must change nothing, and no find may be lost), `scripts/war/ways.ts` |
| `pieces/lay.ts` (server) | where one is met on the ways, clear of towns, of one another and of whoever bites, the open country with `wary`. Written down by `bake.ts` in `spots/`. The key knows the plan and the ways, not who lives in the open country: whoever changes `open.ts`, `cell.ts` or how `lay.ts` chooses raises `LAID_VERSION` |
| `cell.ts` | `realmCell(cx, cz)`: structures, trees, people, things, spawns of 64 m |
| `tables.ts` | `PEOPLE TALES PLACES THINGS` of Briarvale and all regions; `placeAt`, `talesOf` |
| `tale.ts` | what a tale is, stages, when it is ready |
| `check.ts`, `words.ts`, `reach.ts` | the validator |

Decisions:
- Nothing about a position is stored. The plan is worked out from the land when it is first asked for, on both sides, and thrown away when another land is installed. Every single thing draws its luck from its own name, so adding one does not move the others.
- What roams is worked out per cell from its own seed, on a grid of three by three spots, so groups cannot come closer than 14 m; what the author places comes from the plan.
- Two layers roam. What an area or `wild` says stands on a grid of three by three per cell; the second layer fills what that leaves empty. Beside roads, and four of five in the second layer, they are `mild`: they fight back, but do not begin (yellow name). Nobody is placed inside a wall, a rock or a house (`outOf`).
- How lived in it is: `scripts/realm/crowd.ts [region]` counts in a minute, on foot round lakes and cliffs (`afoot.ts`): seconds without an enemy within 30 m (average under 10, worst under 20), groups pulled a minute running straight ahead (two to four), bodies within 100 m. `holes.ts` says what lies in a gap, `encounters.ts` does it in the real simulation, `draw.ts` and `tour.ts` are for looking at places from above, `places.sh <region> <folder> <size> <from> <count>` for pictures of them as one comes to them on their tracks and from where a visitor stands.
- Things that happen to everybody who is there: `world/realm/pieces/`, one file each, in the shape of `Piece` (`world/vale/pieces.ts`). `/event` on the big land names them, `/event fourth` begins one. `meant` says for whom it begins by itself.
- The server keeps a region going in `server/src/world/realm/`: `settle.ts` (who lives in a cell, patrols, rare ones, discovery), `scenes.ts` (defend, escort), `tools.ts` (useOn), `activity.ts` (`onActivity`: every finished quest and piece of work, with where; settlements grow on it). What counts and what it pays is `world/vale/tales.ts`, for Briarvale and all regions alike.
- Ids carry the region. Briarvale's older ids stay bare, and old characters load as they are.
- Experience is a share of what the level costs (`xpToNext`), so it stays right when the curve is changed.
