# Gear

Sixteen places on the body, armour in cloth, leather and mail, fifteen kinds of weapons, items to level 50. Rules and numbers are pure and live in `packages/shared/src/items/`; the server decides with them, the client shows with them.

| File | What |
|---|---|
| `types.ts` | the words: places (`GearSlot`), what an item is made for (`ItemSlot`), `ItemInstance` |
| `looks.ts` | contract with the wardrobe: `<slot>/<style>/<palette>`, all styles and palettes |
| `budget.ts` | what an item may be worth, prices of stats, ratings, level needed, money |
| `profiles.ts` | what points are spent on and what that is called ("of the Whetstone"); roles of classes |
| `bases.ts` | the 45 kinds of things and who may use them |
| `names.ts`, `generate.ts` | `rollItem`, `fullSet` |
| `rewards.ts` | `itemFor`, `itemChoices`: things promised before they are given |
| `uniques/`, `uniques.ts` | things made by hand, matching suits, set bonuses |
| `tables.ts` | `rollTable(id, ctx)`, all drop tables |
| `equip.ts` | who may wear what, swapping, the bag, comparing |
| `stats.ts` | adding up: `gearStats` is the gear part of `playerStats` |
| `starter.ts`, `shelf.ts` | what people arrive in; sizes of bag (40) and bank (64) |

Server: `sim/combat/gear.ts` (when one may change), `sim/combat/loot.ts`, `dev/gearCommands.ts`, migration 009. Client: `ui/windows/{character,bag,items,drag}.ts`, `ui/logic/gear.ts`, `ui/icons/gearArt.ts`, `render/portrait.ts`, `audio/gear.ts`. Messages: `protocol/gear.ts`, `validation/gear.ts`.

## The budget
A full uncommon set at item level L is worth what the first version's three pieces were: 3.1 points per level, times rarity (1, 1.35, 1.7, 2.1, 2.4). `SLOT_SHARE` divides that over the body and adds up to 1; armour comes on top, by armour class.

Measured with the real simulation (levels 5, 11, 20 and 50), a character in the average new set does 0.99 to 1.06 of the damage of one in the old three pieces, on 0.90 to 1.01 of the health; the mage is the one with less. That took three corrections, all worth knowing before changing anything:
- Damage gear carries health by class (`BLOOD` in `profiles.ts`: how much of everything else is given up for it). Without it a warrior did 16 % more damage on 55 % of the health.
- Fractions of a point are rounded by a die (`crumb` in `statsOf`). A ring of level 3 is worth a third of a point of power; always rounding the same way took most of the power off low-level gear and turned it into health.
- A point of crit does 0.6 to 0.85 of a point of power, haste 0.7 to 1 for warrior and ranger, **0.4 for a mage** in a long fight, who runs out of mana. `npx tsx tests/bots/gearWorth.ts` prints the table. Run it, `balance.ts` and `valeBalance.ts` after touching prices, shares or class numbers.

The labs dress people with `dress()` in `tests/bots/balance.ts`: the average of forty outfits as they are found. One drawn outfit measures who was lucky, and one made with every die at a half rounds all small pieces the same way (a level 5 warrior had half as much offence again as real ones).

Crit, haste, guard and spirit are ratings on the item and shares on the character; the same rating is worth less at a higher level. Haste shortens casts, swings and the global cooldown (`hasted`, used by the server and by `CastPredictor`). Guard takes a share off all damage. Spirit mends more and brings mana and focus back. Caps: `STAT_CAP`.

## How to
- **An enemy's drops**: `EnemyDef.loot` names a table. `scant`, `common`, `elite`, `champion`, `boss` work at any level.
- **A dungeon boss**: what it has of its own stands with the dungeon (`LOOT` in `dungeons/<name>/script.ts`), how much of it somebody finds goes by how many have earned it (`dungeons/spoils.ts`, docs/party.md). For later countries, tables like `[named(0.7, [ids]), roll(1, { uncommon: 0.35, rare: 0.65 }, 2, ALL_MINE)]`, until they have lists of their own: `sunscar_boss`, `gloam_boss`, `palewaste_boss`, `cinder_boss`, `wyrm_boss`.
- **A thing with a name**: a line in `uniques/<country>.ts` (`unique(...)`, `suit(...)`) and, for a new file, a line in `uniques.ts`. Ids are saved with the item: never rename or remove one.
- **A quest reward**: `itemFor(slot, ilvl, rarity, classId, seed)` or `itemChoices(...)` for up to three. The choice comes back as `rewardChoice` in the `quest` message. Give the real item an uid of its own.
- **A merchant**: `regionStock('arms' | 'armor' | 'sundries', from, to)` for a country's levels.
- **Colours of a country**: `COUNTRY_COLOURS` in `looks.ts`. Three of four finds take the palette of the country their level belongs to, so that what is found together goes together.
- **A look**: add to `looks.ts`, tell the wardrobe. Never rename one: looks are saved with items too.

## Rules in play
- Armour cannot be changed while an enemy is after you (`engaged`); a weapon can, for a global cooldown. The seconds after a fight do not count.
- A two-handed weapon takes the off hand; both pieces need room in the bag. Rings and trinkets go to the free place, or the worse one, or where they are dropped.
- Uncommon and better become bound when worn; quest rewards, siege rewards and named things are bound at once. Nothing reads that yet, because players cannot trade.
- 80 % of common drops are made for the finder's class, everything from named enemies is. Empty places come up 2.5 times as often.

## Old characters
Weapon, armour and trinket became main hand, chest and first trinket, one to one, with every point they had; bag and bank keep their order (`tests/integration/gear-migration.test.ts` loads the old shape from a real 007 database). Such a piece was one of three and is now one of sixteen, so it is stronger than its place allows: an old chest of level 8 lasts until about 25, a trinket longer. On purpose: nobody loses anything.

## Dev
`{ k: 'giveItem', base, ilvl, rarity? }`, where `base` may be a unique's id, and `{ k: 'giveSet', ilvl, rarity, role?, armor?, set? }`, which puts a whole outfit on whatever the level.
In the chat, where the server allows dev commands (`client/src/game/gearSlash.ts`, called by `slash.ts`): `/gear 20 epic`, `/gear 12 rare tank`, `/gear barrow`, `/item greatsword 30 rare`, `/item nobodys_oath`.
Pictures: `/ui-preview.html?scene=gear&class=mage&level=34&rarity=rare&role=heal` (also `&set=barrow`), scenes `gift`, `armourer`, `gearloot`, `gearbank`, `uniques`; `?icons=it,sl`. Add `&hold=9000` on a slow machine, or the figure is not there yet.

## Not done
- No weapon speeds or damage ranges: a weapon is its stats. No procs, no use effects on trinkets, no gems or enchanting, no dual wielding (an off-hand blade is an item of its own).
- The arrows go by what is chosen under "I look for", not by talents.
- Balance is measured to level 50 for damage; whole fights only to 20, because there are no enemies above that here yet.
- Helmets cannot be hidden.
