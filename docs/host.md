# The Host: its holds, its people, the Kiln

What stands in a hold, who stands there, and how one sees it from the next hill. Who owns which hold and what follows from that is docs/holds.md.

## Looking at it

| Address or command | Shows |
|---|---|
| `/preview.html?mode=continent&holds=all&x=-2200&z=2500&yaw=190&h=34&d=0&pitch=3&t=0.42` | The occupation as on the first day, from a hill in Hollowdown. `t=0.98` is night, `holds=free` the last day |
| `...?mode=continent&hold=fort,host,3&x=-2422&z=1195&seed=2&right=0&ahead=60` | One hold on the real land: kind, `host` or `free`, strength; the eye so many metres right of and before its middle |
| `...?mode=wild&list=kiln_gate:0,host_tower:1` | Models alone |
| `node src/preview/ink/ink.mjs out.png 430x460 "the_potter: idle, ready/35, slam@0.3/50"` (in packages/client) | Bodies, without a browser |
| `npx tsx scripts/host/lay.ts <kind\|all> [n] [file.png] [host\|free] [strength] [ids]` | Lays holds out on the real ground, walks from the gate to the captain, names what is wrong, draws them from above |
| `npx tsx tests/bots/hostBalance.ts ranks\|squads\|captains\|lords [runs]` | Fights, by class and level |

In the game: `/hold goto Fort Ledger`, F9 to fly.

## How a hold is made

`holdLayout(place, owner, strength)` (shared/src/war/layouts.ts) is the only way in. The same place always gives the same hold; server and client call it separately. It returns `structures`, `spawns` (exactly one with `role: 'captain'`), `things` (one `kind: 'fire'`), `people`, `gates`, `door`, `yards`, `scatterCleared`.

* **Paper first.** A plan is written in metres right of the middle and ahead of it, the gate ahead. `layoutGround.ts` puts every piece where the land will have it: not in water, not on the road, not on a slope it cannot swallow, or a few steps from there, or nowhere. So no two are alike, and none is a circle: camps have three plans, forts five outlines, strongholds follow the ground, a toll gate the road.
* **Kinds.** Watch (a beacon on the highest step), camp, toll, works (timber, quarry, slag, vats, by `trade`), fort in `layouts.ts`; stronghold and works in `layoutBrick.ts`; the Kiln in `layoutKiln.ts`: three walls across a valley, one road, the lava on the left hand all the way.
* **Afterwards.** `free` swaps things for what is left of them (`AFTER`), puts locals round a new fire, hangs their cloth where the hand was, and leaves the shape. Strength below 1 shows damage (`PATCHED`).
* **Burnt farms** (`burntFarm`): up to three round a stronghold, one or two round a fort, one near most camps. They stay burnt.
* A new piece: its kind and footprint in `hostKinds.ts`, its model in `client/src/render/env/kit/host/`, a light in `lit.ts` if it burns. `client/test/host.test.ts` says what is missing.

## Who stands there

`people.ts`. `hostFor(role, level, rng)` gives soldiers (`foot`, `shot`, `fire`, `hound`, `heavy`), `captainFor(id, kind, level, luck)` the captain, `WARLORDS` the lord of each stronghold, `KILN_LORDS` who waits in the Kiln, the Potter last. Abilities are in `hostAbilities.ts` and `OWN`; how they look and sound in `vfx/data/host.ts` and `audio/host.ts`.

Bodies of their own: levy, pike, firepot boy, ganger (`bodies/host/soldiers.ts`) and the Potter. Everybody else wears a body from docs/monsters.md or docs/beasts.md in the Host's colours.

**Measured** (tests/bots/hostBalance.ts): two soldiers are a fair fight for one player of any class from level 8 to 50; three at once kill a careless mage or ranger from 22 on. Captains of watches, camps and forts can be done alone. Warlords are for three; a careful warrior or ranger can just do it, a mage mostly not. Soldiers have about two thirds of the life of an ordinary enemy, because the ordinary ones take longer than docs/BIG_WORLD.md promises from level 14 on.

## From afar

`client/src/render/env/continent/war/`. `feed.ts` shows the holds (`showHolds(defs, stateOf)`, then `changed(id)`). `skyline.ts` draws, in one call, a column of smoke over the five nearest of the holds the Host has (`COLUMNS`; the others come and go as one walks, the Kiln's plume is always there) and a light at the foot of every one by night; a freed hold has neither, so the sky over a country says who has it. The Kiln's plume is 2.7 km high, because the mountains hide the lowest 1.1 to 1.6 km of it from the Highmarch's towns; it feels only a third of the haze, and the Kiln's towers are drawn up to 5 km away, where buildings otherwise end at 1.7. The clouds over Stormcrown lie exactly between it and the Highmarch, so for an eye below them the plume is drawn in front of the clouds, and what mountains hide of it is worked out from the land (`uRidge`, one of 16 directions in every picture). All other smoke dissolves where it reaches the clouds.

Cost, in the real client at the gate: a stronghold (Tallow Keep) 213 draw calls and 681k triangles on `low`, 261 and 745k on `high`; a town (Wethercross) 210 and 704k, 264 and 806k.

## Weak, or left out

* The far bank of the lava in the Kiln is scenery. Nobody can get there on foot, on purpose.
* The Foundry Yard's watch post (Cinderlands) stands right before the Kiln's outer gate.
* Soldiers do not walk the walls, and engines do not shoot.
