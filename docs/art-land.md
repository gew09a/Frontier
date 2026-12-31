# Trees, bushes and rocks made by hand

Models of the art team in the place of ours, behind a switch: `?land=new` in the address. Without it, on Potato, with `look=classic` or `models=0`, and wherever nobody has packed a delivery ([art.md](art.md)), nothing is asked for and no shader has a letter more than before (`grown.test.ts`).

**The server does not notice.** Where a tree stands, what one bumps into, what can be cut or mined comes from the land as ever. It is the model that is made to fit: at size 1 it is exactly as high as ours, and its trunk as broad as our collider.

## Who plays whom

One row for each kind in `packages/client/src/render/env/kit/grown/table.ts`: its models, from which to which size, colours. No row: ours stays. Of several models one is taken that fits the size of the tree, and among those the seed decides, so the same tree always looks the same.

| Kind | Models | What is done to them |
|---|---|---|
| `mossoak`, `oak` | four grown oaks and an old one | Exactly as high as ours. A tree is stretched by a fifth at most and made smaller by a third at most; what is beyond that stays ours. The trunk is made as broad as our collider, by less and less up to the crown |
| `beech`, `spruce`, `birch` | three each | The same. Spruce, fir and larch lose the branches below eight or nine metres (`bare`): ours have none there, and a wood one sees through must not become a wall |
| `larch`, `fir`, `fieldelm`, `poplar`, `seapine` | one each | The same |
| `willow`, `snag`, `hawthorn`, `appletree` | two each | The same |
| `stump` | four oak stumps | As broad as ours, and as high as ours looks (up to 1.1 m), with more bark, not with longer bark |
| `boulder` | five, by size | Larger or smaller as a whole |
| `hazel`; `thicket`; `heatherbush` | hawthorn bushes; brambles and hawthorn; heather | The same |
| what covers the ground: `tallgrass`, `fern`, `reeds` | grass tuft, fern, reeds | In the colours of the country. The lawn under it stays ours |

**A new kind or shape** needs its model in the delivery, `npm run art`, and a line in the row. The size by which it is chosen (`is`) is written down because the helper who plants the far pictures has not seen the model; how high it really is and how broad its trunk the packer measures or reads.

**Colours** are as delivered unless the row says otherwise (`main`, `berries`, `moss`, `bark`). Every shape of a common tree comes in two or three, because no tree of ours has the colour of its neighbour.

**Delivered and not placed anywhere:** young trees and saplings with their logs (nobody of ours is that small), fallen logs (ours are short and thick, theirs long and thin), small stones, slabs, sea stacks, cliff pieces, flowers, wheat, tall grass (its ears are painted yellow and take no colour), mushrooms, iron veins, the Empire's things, and the ground textures.

## How it works

- `scripts/art/world.ts` packs them: one file for each model with all its levels, and for each shared sheet one picture with holes and one of slopes and masks. Sheets are known by what they are, so two kinds of tree may lie on one sheet of leaves. It also takes what the art team still calls `wip`, and says so.
- The helper who casts our shapes fetches a model when its kind first comes into reach (`load.ts`), bakes it into the corners of our batches (`bake.ts`) and hands over its sheets. If anything is missing, one of ours is cast instead.
- Theirs stand in the same batch as ours of that kind: bark and leaves are one draw, and a kind is one draw as before. The leaves have one side where ours have two, so such a batch draws both sides and leaves out the wrong one of ours (`LAND_SIDES`).
- Three shapes: `QuickBatch.setRange` knows a third one. From 124 to 152 m on, a painted picture takes over, made from the middle shape (`impostor.ts`).
- Sheets lie in a small array of their own (`materials/landPage.ts`), packed as the card reads them. Every smaller copy keeps the share of leaves the first one has, or trees would get thinner with every step away from them.

## What it costs

<<<<<<< HEAD
SOON

## The Empire's things

Banners, tents, walls, gates, towers, altar, drum, cages, braziers (`world/empire` of the delivery, 16 models on one sheet) play 25 of our kinds in The Crossing, behind the same switch. The old world keeps its own.

- **Who plays what:** one row for each kind in `client/src/render/frontline/artKit.ts`, one entry for each of its looks: which models, how large, where, in which colours, what is left out, what burns. No row: ours stays. Where something stands and what one bumps into is the server's; the model is made to fit our collider.
- **Four colours on one sheet** (hide, cloth, bone, wood; iron and stone keep theirs): every triangle lies in one area of the mask, so the packer writes the colour's number into its corners (`scripts/art/areas.ts`) and `castThing` (`kit/grown/thing.ts`) paints them.
- **Fire is ours.** Their bowls are empty; `fires` puts a flame, a light and, on towers, the smoke there.
- **Lots stay:** they are cast into the same batches as ours (`reignPack.ts`), three shapes each. Not one draw call more.
- **States:** a burnt banner is theirs without its cloth, charred, with a rag; the altar turns to rubble; cold pyre and cold temple are ours.
- **Gates** are moved apart in the middle (`spread`) and stand in the ground up to their first step, for the stones their tusks stand in are nearer to each other than the feet of our collider.

**For camps that grow and are taken apart again** (steps as in `shared/src/frontline/outposts`), metres along the front:

| Step | Theirs, by the art team | Still ours |
|---|---|---|
| fire | `vhar_post` | `campfire`, `log_pile`, `sack_heap` |
| camp | `war_tent`, `vhar_banner`, `vhar_torch`, `field_barricade` 5.4 | `pelt_rack` |
| works | `field_half_palisade` 5.0 (one shoots over it), `field_lookout`, `vhar_mask` | `field_stakes`, `field_stumps`, `bone_pile` |
| fort | `field_palisade` 5.0, `field_gate` 8.4 (5 clear), `host_tower`, `vhar_cages`, `vhar_spikes` 5.0 | `vhar_mast`, `weapon_rack` |

Lengths of `field_palisade`, `field_half_palisade` and `vhar_spikes` join end to end at exactly 5.0, outside is +z. Nothing is made for "half put up": a `field_half_palisade` says it for a wall, a tent is there or not. **Missing for our side:** everything (tent, banner, barricade, palisade, gate, watchtower, wagon); the art team knows. **Missing for theirs:** cloth to hang down a wall (cut out of their banner for now), tusks, streamers, shackles, pyre, temple, houses, stakes in earth, what is left after a fire.

Triangles for one, near / between / far, mean of its looks (ours: near / far):

| | theirs | ours |
|---|---|---|
| `war_tent` (266 on the coast) | 2264 / 730 / 308 | 722 / 72 |
| `field_palisade` (225) | 1018 / 501 / 160 | 3327 / 223 |
| `vhar_banner` (187) | 982 / 341 / 120 | 1631 / 164 |
| `vhar_post` (169) | 990 / 274 / 103 | 1996 / 196 |
| `ember_brazier` (149) | 1368 / 608 / 238 | 1262 / 88 |
| `vhar_mask` (119) | 1638 / 459 / 138 | 1775 / 180 |
| `vhar_altar` | 5242 / 2156 / 682 | 5729 / 508 |
| `vhar_great_tusk_gate` | 8625 / 3287 / 1011 | 19112 / 802 |
| `vhar_firetower` | 5785 / 2636 / 840 | 7018 / 414 |
=======
Counted in the preview, the same views, everything that is drawn (shadows, too):

| View | Draw calls before, after | Triangles before, after |
|---|---|---|
| Thick broadleaf wood | 146, 146 | 1,071,000, 963,000 |
| The same from 60 m above | 127, 127 | 725,000, 613,000 |
| Conifer wood, two directions | 134, 134; 114, 114 | 927,000, 815,000; 858,000, 743,000 or less |
| Meadow | 142, 141 | 725,000, 711,000 |

**What a leaf costs is not its triangle but its area**: the card works out every leaf that lies behind another. Crowns came with three to four times as many square metres of leaves as ours, and a wood took twice as long to draw. So `bake.ts` keeps as many as ours has (`leaves` in the row), from outside to inside, and the sheets are not sharpened towards the horizon (`anisotropy`), which nobody sees and which cost a third. Processor time of the software card for one picture, before and after: with the full shaders a wood 6.3 and 6.4 s, a meadow 1.9 and 2.0 s, which is the same within what two runs differ by; **with the shaders for machines without a graphics card a broadleaf wood takes a third longer (4.5 and 6.0 s), conifers an eighth (3.2 and 3.6 s)**, because there every pixel pays for both sides of every question. **Not measured: a real graphics card.**

On the card: 14 MB of sheets at most, 7 MB at the lowest setting, and about twice as many corners as ours (250,000 against 105,000 in the wood). Down the line: 5.5 MB if one sees every kind there is, each when it first comes into reach.

## Pieces of cliff

The ground is a map of heights and never upright. Pieces of cliff stand before its steep faces, and rocks in the sea: `cliff_low`, `cliff_mid`, `cliff_high` (4, 8 and 14 m from one to the next; 3.8, 7.7 and 13.4 m high), `sea_stack`.

- **Where:** lines and single ones in `packages/shared/src/frontline/crags.ts`. A line runs along the edge where the tops meet the ground, the rock on its left. No heights: they are measured when the land is there.
- **How they sit, and what one bumps into:** `cragsBuilt.ts`, the same for server and page. The top edge at the back meets the ground, the foot goes into it, low pieces come at both ends of a line. One box each, on whose top one can stand.
- **Drawn** by `client/src/render/env/continent/crags.ts` up to 900 m, one draw for each kind; with `land=new` the art team's, else plain ones of ours (`kit/crags.ts`).
- Keep 3 m from roads and paths (whoever draws the lines).
>>>>>>> faba025c2
