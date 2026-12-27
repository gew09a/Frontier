# Two more trades, found recipes, and small things (`crafts_trades`)

Number 9 of the order in pull request 1. Two more trades, places to work in every country, sixteen patterns that somebody has to be relieved of first, and rings, amulets and trinkets. In the game: Larkwell, Nell Barrowby (weaving) and Tamsin Vale (woodwork); one works from Hollowdown on, first in the storehouse of Wethercross. `docs/CRAFTS.md` has the reasons, `STATUS.md` what is not measured.

## What it is
1. **Weaver and woodwright take pupils.** 57 patterns instead of 27, small things included. A mage could make two things of the 27, now twenty-five; every class can make its weapon and a whole suit out of two trades.
2. **Places to work.** The code found no anvil outside Briarvale, though `STATUS.md` said so. Now the smithies and armourers' of the continent can be worked in, and its storehouses have a loom and a workbench. All four trades in every country; Briarvale has anvil and bench, as before.
3. **Recipes one finds.** Sixteen, four to a trade, on people and beasts of Briarvale and Hollowdown. What is made with one has the level of the usual thing and 1.06 of its points: over a rare find (1.05 at best), under a boss's named one (1.08). The dice are in the finding, none at the anvil.
4. **Rings, amulets and small things.** Ten patterns for the five places no trade could fill, rares of their level with the usual budget. The bases were there already.

| Trade | For the neck | For a finger | For the pocket |
|---|---|---|---|
| Smith | Amulet | Ring | Coal Cage |
| Leatherworker | Neck Pouch | | Lucky Pouch |
| Weaver | Knotwork | | Wish Knot |
| Woodwright | | Ring | Whittled Charm, Smoulder Box |

5. **The stores scroll.** They ran out of their window when somebody had more kinds than fit.

## Files outside the piece
All of it, there is no folder for crafting. By place:
- crafting's own: `shared/src/crafts/`, `server/src/world/crafts/`, `ui/logic/crafts.ts`, `ui/windows/craft.ts`, `ui/css/crafts.css`, `docs/CRAFTS.md`
- one line for the drop: `server/src/sim/combat/loot.ts`
- the new kind of good, `recipe`, wherever kinds are told apart: `data/goods.ts`, `barter.ts`, `purse.ts`, `vale/trade.ts`, `ui/logic/goods.ts`, `goodArt.ts`, `money.ts`, `ui/parts/eating.ts`, `hotbar.ts`, `ui/windows/bag.ts`
- two words in `vale/people.ts`: who teaches the two trades. Nobody new, for the starting zone stays as it is
- the room of the storehouse: `render/env/kit/vale/shops.ts`. On the continent the loom stands where chests stand in Briarvale, the workbench where sacks do. What one bumps into is the same.
- the tests of all this, and `STATUS.md`

## If other work moves things
- **People and beasts:** `crafts/recipes.ts` names sixteen lists of enemies by id. If one of them goes, `crafts.test.ts` says which.
- **Land:** the places to work follow the houses by themselves. Nothing is laid by hand.

## Saved
No migration. A recipe is a good and lies with the purse. Points in weaving and woodwork go into `characters.crafts`, which is free by trade.

## Unsure
- 2.5 in 100 for an ordinary enemy is about forty of them for a recipe. Counted over 8,000 bodies, but nobody has hunted for one.
- For a ranger a charm comes in one cut only (`longroad`), as those one finds do.
- Ten more things to make are ten more first times, 10 points each per material: a hand grows a little faster.
