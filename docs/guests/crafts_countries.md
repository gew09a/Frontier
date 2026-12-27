# Materials and found recipes for every country (`crafts_countries`)

Crafting ended at item level 14. This takes it to 50, for the four trades that are in the game. `docs/CRAFTS.md` has the reasons for the rules, which have not changed. **No positions are in it**: they are laid by the keeper's command, and until a country's are there, people find its hides and recipes and nothing in the ground.

## What there is, where, and how much
Three materials for each of the fifteen countries beyond Hollowdown. Names, colours, what they lean to and all texts are in `crafts/materialsFar.ts`. Hides need no places: nine kinds, by the level of the beast, from level 15 on (`hides.ts`).

| Country (levels) | Hand | Item level | Metal, on `rock`, 44 | Timber, in `wood`, 38 | Fibre, in the `open`, 44 |
|---|---|---|---|---|---|
| The Sallowfen (12 to 18) | 13 | 16 to 18 | Sunk Iron `sunk_iron` | Bog Oak `bog_oak` | Long Reed `long_reed` |
| The Elderwood (14 to 20) | 13 | 16 to 18 | Root Iron `root_iron` | Given Yew `given_yew` | Wood Silk `wood_silk` |
| Skerrow Coast (16 to 22) | 17 | 20 to 22 | Gull Iron `gull_iron` | Mast Pine `mast_pine` | Roof Hemp `roof_hemp` |
| Dawnreach (18 to 24) | 17 | 20 to 22 | Levy Iron `levy_iron` | Quay Walnut `quay_walnut` | Shirt Cotton `shirt_cotton` |
| The Highmarch (20 to 26) | 21 | 24 to 26 | Skarn Iron `skarn_iron` | Leaning Birch `lean_birch` | Clan Wool `clan_wool` |
| The Amberveldt (24 to 30) | 25 | 28 to 30 | Burnt Ore `burnt_ore` | Queue Thorn `queue_thorn` | Amber Grass `amber_grass` |
| Jadewater (26 to 32) | 25 | 28 to 30 | River Jade `river_jade` | Rain Teak `rain_teak` | Step Ramie `step_ramie` |
| The Sunscar (28 to 36) | 29 | 32 to 34 | Pan Copper `pan_copper` | Thirst Acacia `thirst_acacia` | Court Flax `court_flax` |
| Frostmere (30 to 37) | 33 | 36 to 38 | Blue Iron `blue_iron` | Door Larch `door_larch` | Trail Wool `trail_wool` |
| The Gloam (35 to 41) | 37 | 40 to 42 | Dim Iron `dim_iron` | Unlit Pine `unlit_pine` | Wick Cotton `wick_cotton` |
| The Pale Waste (36 to 42) | 37 | 40 to 42 | Court Silver `court_silver` | Garden Lime `garden_lime` | Rime Moss `rime_moss` |
| The Cinderlands (40 to 46) | 41 | 44 to 46 | Mother's Iron `mothers_iron` | Buried Oak `buried_oak` | Fire Floss `fire_floss` |
| Stormcrown (42 to 47) | 41 | 44 to 46 | Struck Iron `struck_iron` | Rod Pine `rod_pine` | Cloud Wool `cloud_wool` |
| The Wyrmspine (45 to 50) | 44 | 48 to 50 | Rib Iron `rib_iron` | Smoke Juniper `smoke_juniper` | Sinew Grass `sinew_grass` |
| The Riven (47 to 50) | 44 | 48 to 50 | Clear Iron `clear_iron` | Tether Ash `tether_ash` | Slack Hemp `slack_hemp` |

**What for:** metal is the main stuff of a smith, timber of a woodwright, fibre of a weaver, hide of a leatherworker, and each is the second stuff of one of the others. Every pattern works with every material of its family. Two countries on the same step differ by colour and lean, never by being better.

## The ground, in words
The same for all fifteen countries. "Seen" counts for all three: within 34 m of a road a place is worth half as much again.
- **`rock`** (metal, at least 100 m from the next of its kind): steep ground within 8 m is best, by far; then scree, bare rock and high mountain; then less good but allowed: badlands, mesa, ash, glacier, rift and storm rock.
- **`wood`** (timber, 110 m apart, on ground that is nearly level, as a trunk lies there): forest of any kind, jungle, mangrove and oasis are best; meadow, heath, marsh, savanna, steppe, scrub and high mountain less than half as good; beach, dunes, salt, lava and snow peak only where a country has nothing else, a twentieth.
- **`open`** (fibre, 95 m apart): anywhere, a little less in thick forest, hardly ever on beach, lava and snow peak.
- Between any two, whatever they are, 15 m. Fewer than the number is fine where a country is small, but not under 12 of a kind (`shared/test/crafts.test.ts` asks for that as soon as a country has any).

With these numbers and `scripts/crafts/lay.ts` all fifteen countries of `e6eb30ef` came out full, and a second run changed nothing. No other rule is needed.

## What else is in it
1. **32 recipes one finds**, two or three in every country, eight to a trade, on ordinary people and beasts there and on some with a name. Never at the end of a dungeon. Same quality as the first sixteen (1.06).
2. **Learning goes on to hand 50.** A harder material teaches a little more, because the steps of the hand grow and what there is to make in a country does not.
3. **What a merchant gives for a material** grows faster beyond item level 12 (52 copper instead of 22 at the top). Without that a finished sword would have brought more than four times its stuff from item level 20 on, and the test "is no way to print money" would have been red. Nothing changes up to item level 12.
4. The two tests that ask for places ask it only of countries that have some.

## Not done
Played by hand, bots, the tests with a database.
