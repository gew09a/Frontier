# Who is played by which model

Models made by hand (npm run art) take the place of the bodies we built out of code. Which one plays whom stands in `packages/client/src/render/models/cast/`: `people.ts`, `beasts.ts`, `dead.ts`; how a role is written, in `role.ts`. This page says the same as tables, with the reasons, and what is still missing. Whoever is not here looks as before: a model that does not fit is worse than none.

Look at them: `preview.html?world=frontline&mode=beasts&rows=front:wild_low_wolf,bear|stag,front:wild_nugget` (a line for every `|`, beside a player, as large as in the game; `&box=1` shows name plate, circle and muzzle).

## Beasts, monsters and plants

**How it is decided.** First by the creature's own id (`BY_NAME`), then by its body (`BODIES`). Many creatures of the front borrow a body that never fitted their name; those go by name. Size is metres to the top of horns and ears at scale 1, the server's scale comes on top. Numbers of the fight, reach and speed are the server's and do not change.

**Coats.** A tint covers a third to a half of the painting, never more than six sevenths, and leaves everything alone that is light on a dark body: horn, tooth, claw (`keeps`). `shade` makes the rest paler or darker. Ordinary beasts have the colours of beasts; strong colours are for rare ones (Gold Beetle, Golden Spider, White Stag, Great River Stag). Tints from the enemy tables count four fifths, and at most 0.42.

| Body | Model | Size | Who, and in what coat |
|---|---|---|---|
| `wolf`, `snow_wolf`, `greymaw` | grey_wolf | 1.3 to 1.4 | brown on the plains, dark in the woods, grey in the mountains, bleached in the snow; Alpha Hound almost black with a red edge |
| `hyena` that are called hounds | grey_wolf | 1.25 to 1.35 | Black Hound, Marsh, Terrace, Cave and Cinder Hound, Wild Dog; Village Dog and Herding Hound smaller |
| `bear` | cave_bear | 1.75 | brown, black, marsh; white in the snow |
| Gray Bear (was an ape) | cave_bear | 2.4 | grey |
| `boar` | boar | 1.25 | brown, black, reddish; Great Sow pale |
| Old Tusker, Old Black Boar, The Hedgefather | bristleback | 1.45 | grey, black, as painted |
| Grass Boar (was an ox) | bristleback | 1.6 | straw |
| `stag`, `elder_stag` | stag | 2.4, 2.6 | all browner than delivered; White Stag, Great River Stag |
| Great Red Stag | gore_stag | 2.75 | as painted |
| `goat`, `ram` | goat | 1.3 | sheep (tups, wethers) and cattle in a ram's body keep the old one |
| Camp Rat (was a hyena) | dire_rat | 1.1 | brown |
| `bat_swarm`, Cave Bat (was a harpy) | giant_bat | 1.5, hangs 0.7 over the ground | brown; Night Bats dark |
| `carrion_bird` | carrion_vulture | 1.6 | all but the next two lines; Great Gull keeps the old one |
| those called crow, The Magistrate, Undertaker | crow | 1.25 | black, ash |
| Prize Cockerel | rooster | 1.3 | as painted |
| `beetle` | horned_beetle | 1.35 | black, grey, bark, Fire Beetle red |
| Gold Beetle (was a rock) | horned_beetle | 2.1 | gold |
| `crab_giant` | shore_crab | 1.55 | |
| `boat_crab` | barrel_crab | 2.0 | up to the Great Shore Crab, 8.6 m |
| `spinner`, `spiderling`, Cave Spider (was a rock) | cave_spider | 1.2, 0.95, 2.6 | Rock Mite pale |
| Giant Tick | blood_tick | 0.95 | |
| `silkmother` | broodmother | 1.5 | Golden Spider gold |
| `scorpion`, `scorpion_giant` | sand_scorpion | 1.75, 3.0 | |
| `ooze` | green_slime | 1.15 | Leechling red |
| Slub, Lost Property, Mud Elemental | mud_goo | 1.7, 2.0 | |
| Vent Ooze, Aunt Clinker; Brine; Vat Nine, The Tallow Alderman | ember_slime; frost_slime; king_slime | 1.35; 1.5; 1.45 | |
| `burrowkin`, `fusetosser` | kobold_digger, kobold_slinger | 1.55, 1.5 | Gallery Burrowkin: kobold_trapper |
| `tallowick`; The Night Foreman; Night Borer | kobold_candle_shaman; kobold_chief; tunnel_mole | 2.2; 2.2; 1.6 | |
| `bogling` | toad_thief | 1.5 | Marsh Thief among them |
| `lizard_hunter` | lizard_spearman | 2.05 | |
| `harpy` | harpy | 1.95 | |
| `marchwing` | griffin | 2.4 | the three owls keep the old one |
| `drake`, `drakeling` | wyvern | 2.8, 1.9 | red, green, plum |
| `drake_crested`, `drake_spined`, `wyrm`, `wyrm_horned` | elder_drake | 3.3, 6.2 | |
| `treant` | old_stump | 4.0 | the four that are real oaks (Harold, The Mother of the Rows, The Figurehead, Elder Treant) keep the old one |
| Thorn Sapling, Strangler | thornling | 2.1 | |
| `frog_giant` | frog | 1.15 | dark olive; the weakest of these |
| `hound`, `hound_pale` (Nine, Turnip, a ranger's dog) | hound | 1.2 | only on our side |
| `lost_hen` | chicken | 0.62 | |

**Small animals** that are there for the eye only (`render/env/vale/herd.ts`): rabbit, squirrel, frog, deer, sparrow, jay, pigeon, crow, hen, duck, cow, dog, cat and horse are played by the models; sheep, goats, pigs, a fox, small rats and small vultures are new and come only where the models are. Geese, gulls, butterflies and fish stay ours.

**On the Empire's ground nothing pretty hops about.** Round the places they hold, their camps, haunts, pickets and gates (`theirGround` in `render/frontline/feed.ts`, up to 30 m beyond) only crows, rats and vultures stand (`GRIM` in `render/env/continent/smalls.ts`). Once a place is ours, the others may come back. Their dogs are enemies and stand there as such; none are added for the eye.

**Without attack of their own:** crow and rooster peck, the dog barks, the frog leaps at one (`makeshift` in `models/animator.ts`).

**Models nobody plays yet**, because nobody in the game is one: basilisk, gnoll_raider, mimic, sporeling, snapjaw, turnip_biter, pot_gremlin, moss_snail, giant_bumblebee, owl. The horse is no mount yet: it has neither saddle nor bridle.

**Bodies that still need a model**, most seen first. The number is a rough measure for the wilds of the front: heads one meets of it, landscape by landscape, added up (all wolves together: 14). Nothing is counted there that lives only in the Aldermark or in caves.

| Heads | Body | Creatures | What it is |
|---|---|---|---|
| 10 | `gloam_stalker`, `quillmane` | six lynxes and Prairie Lion on the front, 14 more elsewhere | big cat, a meter at the shoulder; a second one with a mane |
| 14 | `serpent_giant` | Grass Viper, Root Adder, Water Snake, the Viper Cave, 17 more | snake that rears up |
| 13 | `carrion_bird` as a gull | Great Gull | great white gull |
| 12 | `sprite_swarm` | Spark Midges, four more | a handful of glowing insects |
| 10 | `march_cow`, `mammoth` | Highland, Marsh, Plateau and Plains Ox, Thunder Mammoth (boss), 11 more | shaggy ox with wide horns; a mammoth |
| 8 | `moth_giant` | Lantern Moth, 12 more | moth as large as a dog |
| 7 | `mirejaw` | River Crocodile, Old Crocodile, ten more | crocodile, 2.5 m long |
| 6 | `sand_worm` | Burrowing Worm, Sand Serpent, Giant Eel, Great Serpent (boss), nine more | worm that bursts out of the ground |
| 4 | `marchwing` with an owl's face, `roc` | Mountain Owl, Painted Owl, Giant Hawk, 11 more | great owl; great hawk |
| 2 | `ooze` as a jellyfish | Giant Jellyfish | |
| 2 | `salamander` | Fire, Cold and Cave Newt, five more | salamander with a burning back |
| | `hyena`, `ram` that is a sheep, `giant_ape`, `bogling_caller`, `lizard_shaman`, `mudwallow` | nine, five, five, four, seven, three; none on the front | hyena; sheep with a ram's horns; ape; toad and lizardman with a staff; great toad |
