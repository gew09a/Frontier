# The bestiary: elements, giants, peoples, beasts

What there is to put into the world from level 8 up. The dead, shades, dragons and birds are in
[beasts.md](beasts.md). An enemy names one of these in `EnemyDef.body`; `scale` 1 is the natural size
given here, `tint` lays a colour over it. A body without a `body` line of its own is drawn by its id.

Everything is code: geometry, bones, clips, voices. Nobody needs a file.

## Reading the tables

- **Size**: height in metres at `scale: 1` / rough radius. A body may be scaled between 0.7 and 1.4 before
  its details stop fitting; beasts and elements take more (0.5 to 1.8), peoples less (0.9 to 1.15).
- **Fights as**: what its clips are written for. Every body idles, walks, runs, flinches, reels and dies, and
  answers to every blow (`attack, swing, slam, throw, shoot, dash, nova, bash, shout, bless`) and every cast
  kind; what nobody wrote for it falls back to its ordinary blow and the drawing back of that. The words here
  say where it looks its best.
- **Tints**: `[hex, k]` as in [beasts.md](beasts.md): moves the hue, leaves the contrast, and turns eyes and
  flames along with it. "None" means its colours are the point.

## Elements

| id | what it is | size | fights as | tints |
|---|---|---|---|---|
| `water_elemental` | A river that has got up, wave breaking over its own head, half an oar still in it | 2.75 / 0.85 | surges, slam, wave (`swing`), bolts | bog `#5a6b34` 0.5, blood `#7a2030` 0.5, sea `#2b5f9a` 0.3 |
| `fire_elemental` | Somebody's house, to begin with. It still has the door | 2.7 / 0.8 | surges, bolts, nova | ghost fire `#58c8a0` 0.7, violet `#8a5ae0` 0.7 |
| `cinderwick` | A candle nobody blew out, with the snuffer on a string | 1.5 / 0.45 | small, quick, scratches; come in fours | black wax `#3a3040` 0.7, red wax `#a03030` 0.6 |
| `magma_brute` | Headless, a crater for a hat, basalt columns for fists; speaks from the chest | 3.3 / 1.15 | fists, slam, throws rock | obsidian `#2a2030` 0.5 |
| `salamander` | Black and orange, three metres of it, flames down the spine | 1.15 / 1.05 | bites, spits, tail sweep | blue fire `#2f6fd0` 0.6, ash `#8a8480` 0.6 |
| `frost_elemental` | Shards round a block, a man with a lantern inside the block | 2.95 / 0.85 | surges, bolts, nova | rime `#e8f4ff` 0.4, deep `#24508a` 0.5 |
| `storm_elemental` | A whirlwind with eyes, lightning, a stolen weathercock | 2.95 / 0.9 | bolts, dash, nova | sandstorm `#c09a58` 0.7, snowstorm `#dfeaf4` 0.6 |
| `stone_elemental` | A dolmen that stood up, light in the doorway, a nest on the roof | 3.3 / 1.3 | slow fists, slam, throws rock | red sandstone `#b0623c` 0.6, chalk `#e6e2d2` 0.6, slate `#4a5566` 0.6 |
| `rift_warden` | **Boss.** Four elements chained to a broken ring round a rift | 5.9 / 1.9 | slam, wave, bolts, nova; very slow | none |

## Giants, golems, the wood

| id | what it is | size | fights as | tints |
|---|---|---|---|---|
| `ogre` | Bow-legged, a farm gate and a cartwheel on him, a post for a club | 2.8 / 1.0 | club, belly charge, throws rock | bog `#5f6b3a` 0.4, ash `#7a7478` 0.45, clay `#9a5a3c` 0.4 |
| `ogre_shaman` | Drum the size of a door, antlers, teeth that were not his | 2.9 / 1.0 | every spell is a drum beat; heals, channels | as the ogre |
| `hill_giant` | A cottage roof for a hat, a windmill sail to swing | 4.8 / 1.35 | sail, slam, throws rock | weathered `#6d6a58` 0.35 |
| `frost_giant` | A ship's prow on the shoulder, shields on the belt, an ice axe | 4.7 / 1.35 | axe, slam, throws rock | pale `#cfe0ea` 0.4 |
| `stone_golem` | A watchtower that was never relieved and went to ask why | 4.75 / 1.5 | slow fists, slam, stomp | sandstone `#c09a5c` 0.6, black `#3a3540` 0.6 |
| `treant` | An old oak with a swing still hanging from it | 4.3 / 1.3 | slow fists, slam, roots (`nova`) | autumn `#b8602c` 0.45, blighted `#3f3a48` 0.6, birch `#d8d4c4` 0.4 |
| `osier` | Spirit of the pollards, woven, hollow, with something alight inside | 2.15 / 0.55 | staffless caster, hovers | winter `#cfd8dc` 0.5, thorn `#5a2f3a` 0.5 |
| `sprite_swarm` | Seven of them, and they move as one opinion | 1.75 / 0.6 | darts, bolts | ember `#ff8a3c` 0.6, gloam `#7a5ac8` 0.6 |

## Peoples

Each comes in a fighter and somebody who throws, shoots or sings. They mix within a people, not between.

| id | what it is | size | fights as | tints |
|---|---|---|---|---|
| `hedge_strawman` | Hedge Company of Hollowdown: bandits dressed as the scarecrows they sleep under | 2.0 / 0.5 | sickle and pole | rust `#8a4a2c` 0.3, grey `#6a6a68` 0.35 |
| `hedge_slinger` | The one with the sling | 1.95 / 0.5 | throws | same |
| `hedge_reeve` | Their reeve, a crow on the shoulder and the fence on his back | 2.35 / 0.6 | two-handed; elite or boss | same |
| `fen_hag` | Sallowfen's, bent under a hut of sticks | 2.0 / 0.6 | staff caster, brews | ash `#77727a` 0.4 |
| `pirate_cutlass`, `pirate_gunner`, `pirate_captain` | Wreckers of Skerrow: hook lantern, blunderbuss, a wheel on the captain's back | 1.95, 2.0, 2.25 / 0.5, 0.6, 0.6 | sabre; gun; sabre and shouts | navy `#2f4668` 0.35, bone `#cfc4a8` 0.3 |
| `cult_thrall`, `cult_blade`, `cult_voice` | The Unlit: a dead lantern where a head should be | 2.05, 2.2, 2.3 / 0.5 | club; two blades; caster, hovers | red `#7a2430` 0.4, white `#d8d4cc` 0.45 |
| `clan_raider`, `clan_seer` | Clans of the Highmarch: felt, fleece and a long axe; a goat skull and a pole of streamers | 2.1, 2.35 / 0.55, 0.5 | two-handed; staff caster | other clans: green `#3f6a3c` 0.35, blue `#2f5a86` 0.35 |
| `veldt_lancer`, `veldt_archer`, `veldt_singer` | Saighe of the Amberveldt: four legs, two arms, a long nose and a longer memory | 2.4, 2.45, 2.75 / 0.95 | lance charge; bow on the move; staff caster | dun `#a08050` 0.3, dark herd `#4a3a34` 0.45 |
| `lizard_hunter`, `lizard_shaman` | Lizardfolk of Jadewater: jade spear, turtle shield; feathers, mask, temple lamp | 1.9, 2.5 / 0.55 | spear and shield, throws; staff caster | red caste `#a8402f` 0.4, pale `#d8d0a8` 0.4, black `#2c3038` 0.5 |
| `embalmed`, `embalmed_priest`, `tomb_guardian` | Desert dead: one gilded arm; four jars and the noon behind his head; a statue with a door for a shield | 2.0, 2.35, 2.95 / 0.55, 0.55, 0.95 | shambling fists; caster, hovers; sword and shield | wine `#6a2c34` 0.35, verdigris `#4f8f7c` 0.4 (guardian) |
| `nomad_blade`, `nomad_archer`, `nomad_seer` | Glasswalkers of the Sunscar: mirrors for faces, blades of storm glass, a burning lens under a parasol | 2.0, 2.0, 2.5 / 0.5 | sabre; bow; staff caster | indigo `#33407a` 0.35, white `#eee6d2` 0.4 |
| `rime_hunter`, `rime_caller` | People of the floe: harpoon and walrus-tooth goggles; antlers, drum and a strip of northern lights | 2.1, 2.5 / 0.55 | spear, throws; drum caster | brown fur `#6a4c38` 0.4 |

## Beasts

| id | what it is | size | fights as | tints |
|---|---|---|---|---|
| `stag`, `elder_stag` | Red deer; the old one carries what people hung on it | 2.6 / 0.75, 0.85 | toss, rears | white `#e8e4da` 0.6, gloam `#4a4668` 0.5 |
| `ram` | A boulder of wool with two more for horns | 1.35 / 0.6 | butts, charge | black `#3a3438` 0.6 |
| `snow_wolf` | The Southwood wolf in winter, a size heavier | 1.35 / 0.5 | as the wolf | grey `#8a94a0` 0.3 |
| `hyena` | Laughs first | 1.4 / 0.55 | bites, circles | ash `#6a6468` 0.4 |
| `quillmane` | Great cat with a mane of quills that rises when it means it | 1.8 / 0.8 | claws, pounce, quills (`shoot`, `nova`) | night `#33304a` 0.55 |
| `mammoth` | The riders fell off some years ago. Nobody has told it | 4.1 / 1.9 | tusks, stomp, charge; elite | pale `#cfc8bc` 0.4 |
| `crab_giant` | Man-high shore crab with a garden of barnacles | 1.45 / 1.1 | claws | blue `#2f5f86` 0.5, basalt `#443c46` 0.55 |
| `boat_crab` | The same that outgrew every shell and found a boat | 1.8 / 1.15 | claws; elite | none |
| `frog_giant` | A toad that swallowed the abbey bell; you can hear it | 1.35 / 1.05 | leap, tongue, slam | rust `#a05a34` 0.45, blue `#3a6a8a` 0.45 |
| `ooze` | A jelly with a history, most of it still visible | 1.4 / 0.95 | lunges, engulfs | any: red `#a03040` 0.6, violet `#6a4ab0` 0.6, tar `#2c2a30` 0.7 |
| `mirejaw` | Crocodile with temple steps on its back | 0.95 / 1.25 | snap, death roll, tail | river `#3a5a6a` 0.4 |
| `giant_ape` | Grey back, gold crown, has never once been contested | 2.25 / 1.1 | fists, throws rock | snow `#e4e8ea` 0.6 |
| `serpent_giant` | A temple snake as thick as a barrel, with the temple's collar | 2.45 / 1.1 | strike, spit, coil | sand `#c8a468` 0.55, sea `#2a5a8a` 0.5, white `#e6e4dc` 0.55 |
| `sand_worm` | Bursts from the ground; four lids and a throat with teeth all the way down | 3.6 / 1.3 | bite; `slam` and `dash` go under and come up | bone `#d8ccb0` 0.45, red sand `#a8502f` 0.4 |
| `scorpion`, `scorpion_giant` | Waist-high; and the king's, taller than you, with the king's things on it | 1.6, 2.85 / 0.85, 1.6 | claws, sting (`attack`, `slam`) | black `#2a2630` 0.6, ivory `#ddd0b0` 0.5 |
| `beetle` | Grave beetle, blue-green, with a gold horn | 1.2 / 0.85 | gores, charges | copper `#a8643a` 0.5, plum `#5a2f5a` 0.5 |

## Harmless

Big for their kind, so they can be seen. They run, peck, listen, and die if somebody insists.

`critter_hare`, `critter_hare_snow`, `critter_fox`, `critter_fox_sand` (all ears), `critter_fox_snow`,
`critter_lizard`, `critter_newt` (glows, for the firelands), `critter_iguana`, `critter_crab`,
`critter_gull`, `critter_crow`, `critter_finch`. About 0.8 to 1k triangles each, the crab 2.7k.

## Which biome, at a glance

Hollowdown: hedge folk, ram, stag, ogre, crab, ooze. Sallowfen: hag, toad, water, ooze, serpent. Elderwood:
osier, treant, sprites, elder stag, stone. Skerrow: pirates, crabs, storm. Amberveldt: Saighe, hyena,
quillmane, beetle. Highmarch: clans, ram, hill giant, golem. Jadewater: lizardfolk, mirejaw, ape, serpent.
Sunscar: embalmed, Glasswalkers, scorpions, worm, beetle. Firelands: fire, cinderwick, magma, salamander.
Frosthollow: rime people, frost giant, mammoth, snow wolf, frost. The rifts: `rift_warden` and all elements.

## Voices

Every body has an alert, a cry of pain now and then when it is hit, an attack, an end and a step:
`client/src/audio/bestiary.ts`, recipes in `audio/recipes/bestiary.ts`. An
enemy that borrows a body borrows its voice. Bigger scale does not lower the voice by itself; give it a
line of its own there if it matters.

## Adding one

1. A file under `render/characters/bodies/` (`elementals/`, `giants/`, `peoples/`, `wilds/`), one line in
   `registryMonsters.ts`, one line in `audio/bestiary.ts`.
2. Take a clip set and give it a bearing with `withPosture`. Clip sets for what is not a person:
   `surgeAnims` (no legs), `fistAnims`/`ogreAnims`/`drumAnims` (big), `spearAnims`/`slingAnims`/`gunAnims`,
   `hoofAnims`, `hyenaAnims`/`catAnims`/`lowAnims`, `toadAnims`, `pincerAnims`/`gougeAnims` (many legs),
   `mountedAnims` (rider), `coilAnims` (serpent, worm), `oozeAnims`, `hareAnims`/`birdAnims`.
3. Look at it. `node src/preview/ink/ink.mjs out.png 300x290 "ogre: idle/20, ready/90, *ready/30, attack@0.3/40, death@3/30"`
   draws a contact sheet without a browser (`*` is the silhouette, `line: a, b` stands them side by side).
4. `test/monsters.test.ts` checks the rest: bones, budget, name plate height, feet that do not skate, corpses
   that lie on the ground, a voice.

Body plans beyond the person: `beast`, `crawler` (with optional `claw`), and in `plansMore.ts` `rider`, `serpent`,
`blob`. All of them fill the base bones, so name plates, circles, muzzles and corpses need to know nothing.
Extra bones move by drives; the new ones are `curl`, `whip`, `spin`, `orbit` (hang it on `root`), `pulse`,
`flicker`, `petal`, `stretch`.
