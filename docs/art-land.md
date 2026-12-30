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

SOON
