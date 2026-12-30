# Who plays the dead, the Empire's creatures, giants, golems and dragons

Models made by others (`npm run art`) stand in for bodies of our own. This is the list for the dead, demons, giants, what has been built or got up, the kin of dragons, and everything the Vhar have made of their offerings. The roles are data: `packages/client/src/render/models/cast/dead.ts`. Animals and plants are in `cast/beasts.ts`, people in `cast/people.ts`. Without the models everybody looks as before.

**Size** is the height in metres at scale 1 up to the highest point, horns, hats and what is carried included; the scale of the enemy comes on top. **Tint** is what the role lays over the model; the tint of the enemy comes on top (`over` in dead.ts). Whatever was painted for the Vhar takes only a third of it. **Light** is the hue of eyes, runes and flames.

## By body

| Body | Model | Size | Tint, light | What is missing |
|---|---|---|---|---|
| skeleton | skeleton_footman; rattlebones for carriers and the fallen | 1.92; 2.0 | none; burnt ones: orange light | |
| barrow_guard | skeleton_footman | 2.15 | bronze | armour: he is an elite and looks like the rank and file |
| frost_dead | skeleton_footman | 2.0 | pale blue, blue light | ice on him |
| bone_archer | skeleton_bowman | 1.98 | none | |
| bone_mage | bone_mage | 2.18 | none | |
| drowned_monk | bone_mage | 2.12 | wet green, green light | a drowned monk of his own |
| wight | bone_mage | 2.22 | faded, teal light | |
| revenant | barrow_king; skeleton_footman where several come at once | 2.5; 2.2 | steel blue, blue light | **a dead knight without a crown** |
| hollow_king | barrow_king | 2.7 | none | |
| ghoul | ghoul | 1.84 | none | |
| drowned | zombie_farmer | 1.88 | green | **somebody drowned**: he has a straw hat and a hay fork, at sea too |
| charnel_hulk | zombie_gravedigger | 2.75 | none | |
| embalmed, embalmed_priest | mummy, mummy_priest | 1.98, 2.45 | none | |
| pale_regent | lich | 3.0 | pale blue, blue light | |
| hollow_choir | choir | 2.78 | violet light | |
| bog_wraith | grave_wisp | 2.3 | none | |
| cinderwick, cinderling | wickling, fire_imp | 1.62, 1.38 | none | |
| hedge_strawman, hedge_reeve | scarecrow | 2.16, 2.5 | none, dark | |
| ogre | ogre | 2.85 | none | |
| hill_giant, frost_giant | cave_troll | 4.5 | none, ice blue | a giant with a weapon |
| stone_elemental, stone_golem | rock_golem | 3.2, 4.5 | none; sandstone, amber light | |
| drake, wyrm, wyrm_horned | elder_drake | 2.95, 6.8, 6.8 | none; the horned one: storm grey, pale light | it does not fly |
| drake_crested, drake_spined, drakeling | wyvern | 2.75, 2.75, 1.75 | green; ice blue; copper | a young one |

## The Vhar and what they offer (The Crossing)

| Enemy | Model | Size |
|---|---|---|
| Vhar Shaman, Gate Shaman, all their casters | goat_celebrant | 2.45 |
| Overseer Sedge, Morvan, Mother Tallow, Ondreg, Morva, the Bonemender | pact_whisperer | 2.35 (scale 1.3 to 1.8) |
| Vhar Brute, Stitched Champion | flesh_golem | 2.42 |
| Overseers Varruk, Murk and Grund, Brannoch, Hobrek, Dorrum, the Gatebreaker | horned_fiend | 2.45 (scale 1.25 to 1.75) |
| Vhar War Hound, Yard, Kennel and Stitched Hound | blood_hound | 1.42 |
| Stitched Soldier, **Possessed Soldier** | embraced | 2.2 |
| **Blood Imp**, **Vhar War Bear**, **Altar Walker**, **Pyre Elemental** | blood_imp, war_bear, altar_walker, pyre_elemental | 1.5, 2.2, 2.45, 2.4 |
| **Scapegoat**, **Thrice-Offered**, **Crawling Hand**, **Blood Elemental** (wild) | scapegoat, thrice_offered, handling, blood_elemental | 1.42, 1.7, 0.95, 2.75 |
| **The Old Offering** (a great one) | old_offering | 2.7 (scale 3.2: 8.6 m) |

Bold: new enemies. The first five fight exactly as whoever they stand in for (`OFFERED` in `shared/frontline/foes.ts`): `foeFor` sends an imp for a hound in one of four, a war bear for a brute in three of ten, a pyre for a shaman in one of five, a possessed one for a soldier in one of twelve from level 14, an altar for a brute in one of five from level 15. War gates let them through too. The wild ones are lines in `frontline/wild/kinds.ts`, the great one in `wild/great.ts`.

## Elves and dwarves the Vhar hold as slaves (The Crossing)

`cast/slaves.ts`. Bodies `elf_f` and `dwarf_m` of the delivery, as tall as 1.9 and 1.5 m in the world whatever the scale of the one they stand in for. Barefoot, ragged trousers and sash (monk), the elf a villager's shirt, the dwarf nothing on his chest; dirty skin, undyed cloth, no helmet, no armor. Collar and cuffs are ours (`models/irons.ts`, one piece per body), until there are some in a delivery.

| Enemy | Stands in for | In the hands |
|---|---|---|
| Enslaved Elf: elf_sling, elf_spear | Vhar Slinger, Spearman | bow_hunting, villager_pitchfork |
| Enslaved Elf: elf_feller, elf_gleaner | Vhar Feller, Harvester | axe_hatchet, nothing |
| Enslaved Dwarf: dwarf_axe, dwarf_spear | Vhar Axeman, Spearman | axe_hatchet, villager_pitchfork |
| Enslaved Dwarf: dwarf_digger, dwarf_hauler | Vhar Digger, Hauler | our pick, nothing |

Same numbers as whoever they stand in for, and they count for him in every quest, lesson and drop. About one in eight of the ordinary troops (`orSlave` in `shared/frontline/foes.ts`): never two side by side, so no squad is made of slaves alone; dwarves where iron and stone are dug, elves where trees are felled, half and half elsewhere. Not among captains, heavy ones, shamans, militia, villagers in their houses, nor at war gates and in halls. Test: `server/test/frontSlaves.test.ts`.

## Whose name says something else than his body

`NAMED` in dead.ts: the Gravedigger, the Drowned Sailor and the Undead Foreman (zombie_gravedigger), the Ghoul King (ghoul), the Elder Fire Drake (elder_drake), the Undead Captain, Undead Guard and Stone Sleeper (barrow_king), Straw Golem, Harvest Wraith, Straw Giant and Reaper (scarecrow), the Plains Banshee (grave_wisp, red light), the Slag Golem (rock_golem, orange light), the Bone Colossus (bone_golem), a Cinder Imp (fire_imp), the brothers of the Abbey (mummy, wet green). Their voices still go by the body: a Straw Giant bells like a stag.

## Still our own, because nothing fits

water, storm, frost, fire and magma elementals · shade · tomb_guardian (but two) · lantern_eater and the Living Flame · bone_dragon · wyrmkin, wyrmkin_seer · ogre_shaman · hedge_slinger · umbral_cultist · eclipse_horror · rift_warden · worldboss · fen_hag · treant (the great one).

Not used: grave_hand. It moves at 0.2 m/s and nobody of ours stays in one place; it would make a good picture for the spell that holds somebody's feet.

## What it takes

60 creatures of 10 kinds in one view (`preview.html?mode=army&world=frontline&n=60&who=…`): 47 draw calls with our own bodies, 59 with the models; 680,000 and 481,000 triangles. There is still one regiment for each kind, but models change to their simpler shapes much nearer to the eye (`ranks.ts`), so a kind stands in two or three bands.
