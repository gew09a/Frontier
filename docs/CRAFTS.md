# Making things

The owner, 2026-12-25: "when it makes sense, needs a whole crafting system that you choose which you want." So this is chosen, and told to him the same day. (The first brief had left crafting out; that no longer holds. An auction house stays out.)

## What has to hold
1. **One gathers while playing.** Ore in rock faces and old workings, timber, plants, hides from beasts, later what lies on the bed of lakes and in caves. Everybody can gather everything. What one person takes is still there for the next: every find is one's own. A country's materials have a character of their own (colour, what they are good for, what people say about them), and where something grows follows from the land (ore at cliffs, willow at water), never from a circle on a map.
2. **Five trades:** smith (metal arms, mail, shields), leatherworker, weaver, woodwright (staves, bows, hafts), apothecary (draughts, food, oils). Two at a time; whoever changes loses nothing of what he has learned.
3. **Making is choosing.** A thing is made of a *material* (how high, what it looks like), a *pattern* (what kind it is and what its points go into) and, if one has one, a *finish*: something rare from a named enemy, the bottom of a lake, the end of a cave, which gives it a property that nothing found has. Same things in, same thing out: no dice, nothing is ever ruined.
4. **Nobody makes a hundred daggers for nothing.** One gets better by what one makes for the first time and by orders of people in the world (a reason, a name, a deadline that does not hurt), hardly by repeating.
5. **It is worth it and does not replace adventure.** Made things are as good as a rare find of the same level, inside the budget of `docs/gear.md`; named things of bosses stay the best in their place. What one has made can be raised as one grows and be taken apart again.
6. **Towns matter.** Workshops are buildings of a settlement; what can be made there depends on its size and on what its steward has built. The realm's towns have what fits them. What is delivered makes a place grow.
7. **The maker's name is on it, and it can be handed to somebody.** Players cannot trade at all today: a plain window in which two people show what they give, both agree, and the server swaps it in one step, or not at all. Bound things stay bound.
8. **The server decides everything**: what is there, who has taken what, what comes out. Materials are data; ids are for ever. No fight number of a class changes.
9. Peoples (docs/DEPTHS.md, 4) will bring patterns, materials and looks of their own: leave room for them.

## Steps, each playable
1. Gathering, a place for materials that does not fill the bag, the smith and the leatherworker in Briarvale's Larkwell, first patterns for levels 1 to 10, one order as a quest.
2. All five trades, patterns to level 20, finishes, raising and taking apart, workshops in the realm's towns and in founded ones.
3. Handing over between players.
4. Countries up to 50, water and caves, orders that never end.

# How it is built

Data and rules: `packages/shared/src/crafts/`. Server: `packages/server/src/world/crafts/`. Client: `render/crafts/`, `ui/windows/craft*`. Everything a trade can do is a row in a table; the code knows no trade by name.

## The words
| Word | What | Where |
|---|---|---|
| **material** | what a thing is made of: family (metal, timber, hide, fibre, herb), how high (item level and the hand it needs), colours, a lean, what people say about it. It is a good of the kind `material` | `materials.ts` |
| **node** | one spot where a material can be taken: `briarvale:bloom_7`. Laid once by a script after the land and kept, as finds are | `nodes.ts`, `spots.ts`, `scripts/crafts/lay.ts` |
| **trade** | smith, leatherworker, weaver, woodwright, apothecary; two at a time | `trades.ts` |
| **hand** | how far one is in a trade, 1 to 50 | `trades.ts` |
| **pattern** | what comes out: a base of `items/bases.ts` and what it takes of which family | `patterns.ts` |
| **recipe** | a pattern one has to find first, a little better than the usual one | `recipes.ts` |
| **cut** | what its points go into: a profile of `items/profiles.ts` | `make.ts` |
| **finish** | something rare that gives a property nothing found has (step 2) | `finishes.ts` |
| **station** | an anvil, a bench: where a trade can be worked | `stations.ts` |
| **order** | somebody in the world wants a thing | a tale (step 1), `orders.ts` (step 2) |

## Decisions, and why
- **Materials are goods.** They go through the same purse, the same loot message, the same row in the database as a tusk does, so nothing can lose them in a new way. They stack to 999 and have a page of their own, the *stores*: neither the bag nor the odds and ends fill up, and "sell all odds and ends" never touches them.
- **Nodes are entities like finds** (role `node`, nothing drawn by the entity itself): prompt, reach, bar and refusal are the ones there are. What one has taken is one's own (`crafts.taken`, date in ms) and saved, or leaving and coming back would fill the vale again.
- **No dice.** A node gives two, always. A beast with a hide gives one, a big one two. The same material, pattern, cut and hand make the same thing to the last point, on both sides of the wire (`madeItem`), so the window shows the thing itself and not a range.
- **A made thing is a rare thing** of its level: budget of `items/budget.ts` at `rare`, quality exactly 1 where found ones have 0.95 to 1.05. Never epic. The named things of bosses have 1.08 of the same or a better rarity and stay ahead.
- **Recipes one finds** (`recipes.ts`, `recipesFar.ts`) are patterns nobody teaches: forty-eight, twelve to a trade. Somebody who should not have it carries it (2.5 % of the ordinary, 10 % of the elite, 35 % of those with a name), and only for whoever practises the trade and has none yet. What comes out has the item level and required level of the usual pattern and 1.06 of its points: over any found rare of that level (1.05 at best), under a boss's named one (1.08). The bill is a little longer. No dice at the anvil, so what the window shows still is what one gets. A recipe is a good of the kind `recipe`, one of each, never used up and never handed on: having it is knowing it, and it is saved where a tusk is.
- **The level comes from material and hand**: a material has a lowest item level; three steps of the hand above what it needs give one more, six give two. So every step of a trade is worth something, and a thing can be worked over later (step 2).
- **The lean** of a material moves a tenth of the points (soft iron to health, candle iron to critical hits). It is a reason to go to another country, not a bonus: the sum stays the same.
- **What teaches**: the first time one makes a pattern of a material (10), an order (25), anything after that (1). A step from hand *n* takes 10 + 2n. Whoever makes sixteen belts has learned about belts.
- **What a merchant pays** for a made thing is a fifth of what a found one brings, and the workshop takes a tenth for coal and thread. Measured below: nobody gets rich by the anvil, and nobody loses by it.
- **Bound when worn**, like anything found at that rarity. Until then it can be handed over (step 3).
- **Weaver and woodwright are taught in Briarvale and worked beyond it.** Briarvale stays as it is, so no loom has been put there; Nell and Tamsin say where the first one stands: in the storehouse of Wethercross, in Hollowdown (`where` in `trades.ts`, held by `homes.test.ts`). `stationsIn` (`stations.ts`) says which house has what, where, and in which of its looks; a door has to be open for it, and what is `abroad` is not in Briarvale. On the continent the same rule finds an anvil and a bench in every country, Hollowdown first: ore that takes hand 9 had to be carried back over the border before. Looms and long halls it does not find there, no such door is open, so every storehouse of the continent has a loom on the left and a workbench on the right (`storehouse_work` in `kit/structures.ts`); those of Briarvale have their sacks and chests.
- **Small things** (rings, amulets, charms, ember cores): every trade makes two or three, called what somebody of that trade would call them. A leatherworker sews a neck pouch, a weaver ties a knot, a woodwright whittles. Only a leatherworker who also weaves has to find his rings. The bill is short because the thing is worth little. Its picture is in the colours of its material: nobody sees a ring on anybody, so the wardrobe has no say.
- **What two trades both make** (cloak, quiver, shield, axe, mace, greataxe, maul) differs by what it is made of: wood leans to haste, power or health where metal leans to health, crit or guard.
- **Nobody is bothered.** Veins and nettles can be seen and taken by everybody from the first minute. The offer to skin a beast appears only for whoever has taken up a trade, gathered something, or been asked to: before that, F on a body does what it always did.
- **Peoples** later bring patterns (`people?`), materials and palettes; ids are free text and nothing counts on a fixed list.

## What is saved
Migration 016: `characters.crafts jsonb` (default `{}`) with `trades` (points by trade), `now` (which two are practised), `made` (pattern/material pairs done), `taken` (node to date in ms, only what is still growing), and `character_items.made jsonb` (null for everything that was found): who made it, of what, with which cut and finish. Old characters get the default and lose nothing; old items stay null. Unknown materials, patterns and nodes are kept in the row and ignored in the game, so a country taken out for a day costs nobody anything. Tested as 009 and 015 were: a database of the version before, migrated, opened and compared.

## Messages
Client: `craft` with `do`: `make` {npc, pattern, of, cut, tale?}, `take` {npc, trade}, `leave` {trade}; step 2 adds `raise`, `apart`, step 3 has its own (`swap`). No message names a result, a number or a level. Server: `crafts` {trades, now, made, taken} on joining and when it changes, `workshop` {npc, trades} when one stands at a station, null when one has walked away. Taking from a node and skinning are `interact` and `skin` {id}.

## The act
At a vein, a fallen trunk, a bed of nettles and on a hide: three beats in 1.7 seconds and it is done. The tool is in the hand, every beat throws what it hits (sparks and grit, chips, leaves), the thing loses a piece at each, the last is the loudest, and what one gets flies to one. At the anvil three blows in 2.4 seconds, each brighter; at the bench knife, awl, pull. The bar is there because every work has one, and nobody has to look at it.

## Numbers
| | |
|---|---|
| A node | 2, back after 14 minutes for whoever took it |
| Between two nodes one passes anyway | 25 to 40 seconds |
| Gloves, belt, bracers | 5 to 7 pieces: 2 to 3 minutes |
| A weapon | 9 to 13: 4 to 6 minutes |
| A chest piece | 12: 5 minutes |
| A suit of cloth | what one of leather takes: 56 pieces |
| A whole suit with weapon | about 95: 40 minutes, most of it on the way to something else |
| First to fifth hand (iron) | 60 points: one order and four new things |
| Fifth to ninth (Hollowdown) | 92 points |

Materials of the first two countries: Red Bloom 4 to 6 (hand 1), Candle Iron 8 to 10 (hand 5), Ewe Iron 12 to 14 (hand 9), and the same steps in timber, hide and fibre. A rare of level 4 can be worn from level 1, one of 8 from level 4, one of 12 from level 8.
