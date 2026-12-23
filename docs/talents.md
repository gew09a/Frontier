# Talents, spellbook and action bar

For whoever adds a talent, an ability, a tree or a message. What the player sees: **P** spellbook, **N** talents, two rows of twelve on the bar (1 to =, and the same with Shift; Alt casts on oneself).

## The idea in five lines
- A person is a `Build`: class, `known` (ability id to rank) and `talents` (talent id to points). It is replaced as a whole, never changed in place.
- What an ability does in somebody's hands is `resolveAbility(id, build, using)`. Server, prediction, tooltips and bots all ask there. Nobody reads `ABILITIES[id].cooldownMs` to decide anything.
- What an aura or a field of theirs does is `resolveAura(id, build)` and `resolveField(id, build, abil)`.
- Everything else a talent gives (stats, share of all damage, block, regeneration, procs, the hound) is in `talentMods(talents)`, summed up once and cached.
- Chance is the server's. The client is told what came of it: an aura, a cooldown, the event `proc`.

## Where things are
| What | Where |
|---|---|
| Types, shorthand for writing trees | `packages/shared/src/talents/types.ts`, `kit.ts` |
| The nine trees | `talents/trees/{warrior,mage,ranger}.ts` |
| Points, rows, arrows, whole-build check, price of forgetting | `talents/rules.ts` |
| Talents to numbers, abilities in somebody's hands | `talents/mods.ts`, `talents/resolve.ts` |
| The bar: 24 places, usual layout, where new things land | `talents/bar.ts` |
| Abilities, auras, ground | `data/abilities/*.ts`, `data/playerAuras.ts`, `data/fields.ts` |
| What trainers teach, ranks to 50 | `data/training.ts` |
| Learning, forgetting, laying out the bar | `packages/server/src/world/talents.ts` |
| Procs, ground, hounds | `packages/server/src/sim/combat/{procs,fields,companions}.ts` |
| Saving and checking what was saved | `packages/server/src/db/talents.ts`, migration `008_talents.sql` |
| Windows | `packages/client/src/ui/windows/{talents,spellbook}.ts`, `ui/parts/{hotbar,drag}.ts` |
| Pictures of talents, abilities, crests | `ui/icons/{motifs,talents,abilitiesMore}.ts` |
| Effects and sounds | `render/vfx/data/skills/*`, `render/vfx/fields.ts`, `audio/recipes/skills.ts`, `audio/table.ts` |

## Rules of a tree
8 rows, 4 columns, 5 points in the rows above per row, one point per level from 5 on, 46 at level 50. An arrow (`needs`) runs straight down with nothing in its way and asks for the upper talent to be full. The last talent stands alone in row 7 and can be had at level 40. `test/talents.test.ts` in shared checks all of that, and that no talent is out of reach.

## Adding a talent
```ts
talent('whetstone', 'Whetstone', 1, 1, steps(2, 3), (v) => `${v}% more Power.`, (v) => [stats({ power: pc(v) })])
```
One list of numbers makes both the text and the effect, so they cannot disagree. Helpers: `stats`, `self`, `ability(ids | {schools} | {healing}, mods)`, `aura(ids, shifts)`, `pet`, `proc`, `teaches`, and the raw forms `{ t: 'also' }` (the ability does one more thing) and `{ t: 'vs' }` (more against burning, bleeding, slowed, poisoned, marked, weak or stunned targets). Then: an entry in `ui/icons/talents.ts`, or a test says so. The server test `talents.test.ts` runs through every talent and looks for its effect in the simulation by itself; a new KIND of effect needs a new measurement there.

## Adding an ability
1. The definition in `data/abilities/<class>.ts`. `talented({...})` if it comes from a talent, otherwise trainers teach it at `levelReq` (or `TAUGHT` in training.ts). Texts take `{dmg} {heal} {ward} {over} {sec} {r} {range} {n} {gain} {regen} {taken} {pulse} {strike} {pack} {finale}`; they are worked out for the reader.
2. Its aura in `playerAuras.ts` (`tag` says which state it puts the target in), its ground in `fields.ts`.
3. Picture, effect, sound: `abilitiesMore.ts`, `render/vfx/data/skills/<class>.ts`, `audio/table.ts`. All have fallbacks, and tests that insist on more.
4. `tests/bots/talentLab.ts` for what it is worth.

Effects beyond damage, heal and aura: `field`, `recover`, `cooldown` (ready now, or sooner), `calm`, `reap` (all that was still to bleed, at once), `splash`, `leech`, `kindle` (heals whoever is hurt most nearby), `ward`, `pet`, `dash` with `dir: 'target'`.

## Boons and agreement
An aura with `empowers` makes certain abilities better: `{ of, cast?, cost?, cooldown?, might?, crit?, spent }`. Those that change cast time, price or cooldown change what the client shows at the key press, so both sides must mean the same aura. The client names what it counts on (`using` in the `cast` message). The server refuses with `changed` if it is gone, and leaves an aura of that kind out if the client did not name it (it came while the message was on its way). `spent` ones start full and lose one stack per use, on both sides at once.

## The hound
A `Packbond` ranger's hound is an entity of kind `npc`, role `companion`, body `hound` (`hound_pale` for the old pack), `meta.owner`. Enemies do not know it exists: its threat and its kills are its owner's. It is not saved; whoever has the talent has the hound.

## The bar
`p.self.bar` has 24 entries: an ability id, `good:<id>`, `quick:potion` or `quick:food` (the best I carry), or null. `barFrom` cleans whatever a client or the database says. Saved only once the player has moved something (`action_bar` null means the usual layout, whatever that is by then). New abilities land in the first free place, never on top of something.

## Saving
`talents` jsonb and `action_bar` jsonb on `characters`. On load the build is judged by today's rules. If it does not add up (a tree was changed, a talent is gone), all points are free again and it is logged. So trees may be changed at any time without a migration. Forgetting costs `respecCost(level)` at one's own trainer; `{ k: 'respec' }` and `{ k: 'talentTree', tree }` are the dev commands.

## Numbers
The lab `node --import tsx tests/bots/talentLab.ts <level> [parts <tree> | sources]` plays every build with the same careful player: damage over a minute against one and against four, how long a guard lasts, how much a healer mends, a fight of equals. `packages/server/test/talentPower.test.ts` holds the result in place.

`enemyAnswer(level, rank)` in `combat.ts` is what enemies above level 10 get for the talents people have by then. Ordinary enemies get less of it (`MANY_…`), so that an everyday fight takes as long at 50 as at 8: about 5 s with everything on the bar, 7 to 10 s with the plain kit (`fightLength.test.ts`). They once lingered on purpose from 20 on; that felt like work. "Everyday" (`EVERYDAY` in `tests/bots/greedy.ts`) means somebody who needs a moment for each key and keeps what has a long cooldown for something worth it; the flawless lab player is about 2 s faster. Elites, champions and bosses only get the answer to talents. Whoever writes a new enemy for level 30 need not think about any of this: `hp` and `hpPerLevel` as for level 5, the rest happens in `enemyStats`.
