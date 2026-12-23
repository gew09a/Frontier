# The bestiary, first half: the dead, the shades, dragons, great birds, and the mount

Bodies for levels 8 to 50. Every id below is a name for `EnemyDef.body`. They live in
`client/src/render/characters/bodies/{undead,shades,dragons,birds}/`, are listed in
`registryBeasts.ts`, and speak through `client/src/audio/beasts.ts`.

## For whoever writes enemies
```ts
{ id: 'fen_drowned', body: 'drowned', scale: 1.0, tint: ['#5f8f7a', 0.4], radius: 0.65, ... }
```
- **`body`** any id from the tables. Left out: the enemy's own id.
- **`scale`** 1 is the size in the table. 0.8 to 1.4 always looks right; beyond that take another body. Big ones move more slowly by themselves.
- **`radius`** the server's own circle. Take the one from the table times `scale`.
- **`tint`** `[hex, k]`. Moves the hue of every facet and leaves its lightness alone, so contrast, teeth and linen survive. `k` 0.3 is a cast, 0.5 a breed, 0.7 another animal. Lights (eyes, fire, runes) turn with it. Dark tints darken a little, pale ones lighten: they give ice, ash and bone, not paper white.
- **Voices** come with the body: alert, hurt, attack, death, steps, wings. An enemy that borrows a body borrows its voice.
- **Clips.** Every body answers every action and every cast kind; nothing is left standing with its arms down. The column *Does best* names what it was made for: use those for `fx.cast`.

### The dead
| id | what | height m | radius | does best | tints that work |
|---|---|---|---|---|---|
| `ghoul` | hunched runner, long arms, spine like a saw | 1.7 | 0.55 | attack (rake, rake, bite), dash (leap), shout | `#b04a30` 0.6 fresh from the fire, `#7f8fa0` 0.4 cold country |
| `drowned` | bloated villager, weed, miner's lantern | 1.9 | 0.65 | attack (overhand), slam, throw (retches brine) | `#5f8f7a` 0.4, `#7a6a50` 0.5 peat instead of water |
| `drowned_monk` | sodden habit, crozier with a bell; caster | 2.0 | 0.6 | channel, throw, nova | `#5a6a8a` 0.4 another order |
| `bone_archer` | levy with a yew bow | 2.0 | 0.5 | shoot, cast `shoot` | `#a08a60` 0.4 desert dead |
| `bone_mage` | robed skeleton, skull staff, loose pages | 2.1 | 0.5 | channel, throw, nova | `#8a3a3a` 0.5, `#3f7a5a` 0.5 the robe says which school |
| `revenant` | dead knight, great helm with a cold fire out of the crown | 2.3 | 0.7 | attack, swing, bash, slam | `#8a2f2a` 0.7, `#7a7a5a` 0.4 |
| `charnel_hulk` | four men sewn into one, cleaver, third arm with a lantern | 2.8 | 1.05 | slam, swing, throw. Elite or boss | `#7a8a6a` 0.3; not much more, the patches are the point |
| `bog_wraith` | peat and roots round a wisp; hovers | 2.3 | 0.6 | channel, throw, attack | `#4a5a6a` 0.5 for a mountain tarn |
| `pale_regent` | the king's regent, crown of icicles, heart in a cage; hovers. Boss | 3.0 | 0.85 | channel, throw, nova, slam | none: he is somebody |
| `frost_dead` | soldier half under ice, axe | 2.0 | 0.6 | attack, swing, slam | `#c0a080` 0.4 salt instead of ice |

### Shades of the Gloam
| id | what | height m | radius | does best | tints that work |
|---|---|---|---|---|---|
| `shade` | a traveller in a broad hat, half of him gone; hovers | 2.1 | 0.5 | attack (rakes), channel, slam (engulfs) | `#2f8f7f` 0.6, `#8f3a4a` 0.5 |
| `gloam_stalker` | faceless hunting cat, eyes along the ribs, mane of smoke | 1.5 | 0.75 | attack, dash (pounce), shout | as for the shade |
| `lantern_eater` | walks on its knuckles, swallowed lanterns in its ribs | 2.3 | 0.95 | attack, slam, throw. Elite | `#4a6a5a` 0.4 |
| `umbral_cultist` | blank mask, black moon behind the head; caster | 2.0 | 0.5 | channel, throw, bless | `#7a2f4a` 0.5 a higher rank |
| `hollow_choir` | nine faces and one robe, all singing; hovers. Elite | 2.8 | 0.85 | shout, channel, nova | `#a08a50` 0.4 |
| `eclipse_horror` | the sun's place on four arms; hovers. Boss | 6.3 | 1.75 | slam, nova, channel, attack | none |

### Dragons and their kin
| id | what | height m | radius | does best | tints that work |
|---|---|---|---|---|---|
| `drakeling` | man-high, all head and paws and ears | 1.8 | 0.7 | attack (bite, paw), dash | any, 0.6 to 0.8 |
| `drake` | horse-sized, ram's horns, club on the tail | 2.8 | 1.15 | attack, swing (tail), slam (wings), throw (breath) | any: `#3f7f8f` 0.6 coast, `#d8e0e8` 0.85 ice grey, `#7a2f8f` 0.6 |
| `drake_crested` | the same with a frill, a nose blade and a fin on the tail | 2.8 | 1.15 | as above | greens and golds by nature |
| `drake_spined` | the same with a crown of spikes; frost by nature | 2.8 | 1.15 | as above | blues, whites |
| `wyrm` | great dragon, 18 m long, fire between its throat plates. Boss | 6.6 | 2.55 | throw/channel (breath), slam (wings), swing (tail), shout, dash | `#2f6f4f` 0.75, `#4a3a9a` 0.75: the fire turns too |
| `wyrm_horned` | the same with two scythes and a blade along the nose, no fire | 6.6 | 2.55 | as above | storm and stone colours |
| `bone_dragon` | a wyrm dug up again, iron bands, rags for wings. Boss | 6.1 | 2.35 | as above | `#8fb0c0` 0.3 |
| `wyrmkin` | upright dragon man, great cleaver | 2.3 | 0.75 | attack, swing, slam | match the wyrm they serve |
| `wyrmkin_seer` | robed, folded wings, staff with an ember; caster | 2.3 | 0.7 | channel, throw, nova | the same |

### Great birds and other flyers
| id | what | height m | radius | does best | tints that work |
|---|---|---|---|---|---|
| `roc` | eagle that takes sheep; 11 m across. Elite | 3.5 | 1.26 | attack (peck, both feet), slam (gust), shout | `#5f7f9f` 0.75 stormcrown, `#e8e4dc` 0.9 ash |
| `carrion_bird` | bald neck, judge's collar | 1.6 | 0.57 | attack, shout | `#a08a60` 0.5 desert |
| `marchwing` | horned owl before, snow cat behind, ringed tail | 2.5 | 1.06 | attack, swing (tail), slam, dash | `#b08a5a` 0.5 summer coat |
| `harpy` | gull's wings, somebody's net for a shawl; always in the air | 2.1 | 0.6 | attack, throw, shout | `#7a5a4a` 0.5 inland |
| `bat_swarm` | fifteen bats, one enemy | 2.0 | 0.7 | attack | `#c0c0c8` 0.6 cave-white |
| `moth_giant` | eyes on its hind wings, dust | 2.2 | 0.83 | nova, throw, attack | any, 0.4 to 0.6 |

## Flying
Bodies with a `flyer` plan (the mount, all dragons but the kin, roc, carrion bird, marchwing) walk like
beasts and fly when told. `view.update(dt, { speed, moveAngle, vy, grounded: false, flying: true })`
is all it takes: beats, glides, banks, climbs, dives, lands by themselves.
- Hard on the spot and uphill, a few beats now and then in level flight, none downhill (`AnimSet.flight`).
- The wings open when `flying` turns on and the legs push off; they fold when it turns off.
- Attacks and breath work in the air: they only add to what neck, tail and wings are doing.
- `view.wingbeats` counts strokes; `Actors` turns them into `local:wingbeat`, which the audio plays.

## Riding
| id | what | height m | radius | does best | tints that work |
|---|---|---|---|---|---|
| `mount_wyvern` | saddled wyvern on two legs and its wrists, slate blue with copper wings, leaf at the end of the tail | 3.1 | 1.5 | flying; attack (bite), swing (tail), slam (wings), shout | not looked at; the saddle would take the colour too |

`mountUp(riderView, riderDef, mountView)` in `mounted.ts` answers with one `FrontierCharacter`: its
`object` is the mount's, casts and blows go to the rider. `dismount()` gives the rider back. Another
mount needs a bone called `seat`; the numbers a saddle is built to are `SEAT` in `clips/ride.ts`. How
people sit follows from what is in their hands: `RIDING` there has one line per grip of
`outfits/stance.ts`, and changing weapons in the saddle changes the seat.

## How it is built, for whoever adds one
- `wings/plan.ts` neck, tail and wings on top of a beast plan; `wings/motor.ts` flight; `wings/spread.ts` one wing between folded and spread; `wings/chain.ts` necks and tails (a tail on the ground lies on it).
- `head` hangs on the last link of the neck, so `rig.order` puts parents first. Loop over that, not over indices.
- `bodies/dragons/skin.ts` hides and sheets that remember their weights, `wing.ts` skin wings, `head.ts` skulls, `build.ts` the rest; `bodies/birds/plume.ts` feathers.
- `clips/dragon.ts`, `bird.ts`, `shamble.ts` (unarmed dead, slow and fast), `phantom.ts` (hovering, with nails).
- `size` in a definition: written at the size of a horse, drawn that many times as big.
- New drives: `echo` (does what another bone does, late: extra arms), `flap` (small wings).
- Looking: `?mode=cells`, see `preview/cells-mode.ts`. `drake!3f7f8f!0.6!1.4` is tinted and scaled, `mage@mount_wyvern` rides, `warrior+mainhand/greatsword_fine/steel@mount_wyvern` does it with something else in his hands. Ways to fly: `hover fly cruise climb dive bankL bankR sink takeoff land`.

## Decided, and not done
- Names are ours: the lich is the pale regent, the stitched one the charnel hulk, the griffon the marchwing.
- Hovering bodies have no real height; the server sees them on the ground.
- The dead lie down: `layNeck` lays a long neck along the ground when the clip's `limp` goes to 1; small wings (`flap`) fall flat by themselves.
- Harpy, bats and moth beat their wings by the clock and are not heard doing it.
- No two-headed or wingless wyrms yet. Wyrmkin have a plain tail, without the springs of the great ones.
