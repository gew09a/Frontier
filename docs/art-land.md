# Trees, bushes and rocks made by hand

Models of the art team in the place of ours, behind a switch: `?land=new` in the address. Without it, on Potato, with `look=classic` or `models=0`, and wherever nobody has packed a delivery ([art.md](art.md)), nothing is asked for and no shader has a letter more than before (`grown.test.ts`).

**The server does not notice.** Where a tree stands, what one bumps into, what can be cut or mined comes from the land as ever. It is the model that is made to fit: at size 1 it is exactly as high as ours, and its trunk as broad as our collider.

## Who plays whom

One row for each kind in `packages/client/src/render/env/kit/grown/table.ts`. No row: ours stays.

| Kind | Model | What is done to it |
|---|---|---|
| `mossoak`, `oak` | oak_grown_a | From 13.4 to 20 m only: a tree is stretched by a fifth at most. Whatever is higher stays ours, so no wood gets lower. On the coast that is half of all oaks. The trunk grows broader up to the first boughs |
| `stump` | oak_grown_a_stump | As broad as ours and made as high as ours looks (up to 1.1 m), with more bark, not with longer bark |
| `boulder` | boulder_a | Larger or smaller as a whole, all sizes |
| `hazel`, `thicket` | hawthorn_a | The same |
| `tallgrass` (what covers the ground) | grass_tuft_a | In the colours of the country. The lawn under it stays ours |

**A new kind** needs its model in the delivery, `npm run art`, and a row: which model, its height, from which to which size, how broad its trunk is, its colours. `high` is written down because the helper who plants the far pictures has not seen the model.

**Colours** are ours to choose: leaves or stone, a second one (moss, berries), bark. Each row has two or three looks. The colours they come in are a third as bright as our meadow.

## How it works

- `scripts/art/world.ts` packs them: one file for each model with all its levels, and for each shared sheet one picture with holes and one of slopes and masks. Sheets are known by what they are, so two kinds of tree may lie on one sheet of leaves. It also takes what the art team still calls `wip`, and says so.
- The helper who casts our shapes fetches a model when its kind first comes into reach (`load.ts`), bakes it into the corners of our batches (`bake.ts`) and hands over its sheets. If anything is missing, one of ours is cast instead.
- Theirs stand in the same batch as ours of that kind: bark and leaves are one draw, and a kind is one draw as before. The leaves have one side where ours have two, so such a batch draws both sides and leaves out the wrong one of ours (`LAND_SIDES`).
- Three shapes: `QuickBatch.setRange` knows a third one. From 124 to 152 m on, a painted picture takes over, made from the middle shape (`impostor.ts`).
- Sheets lie in a small array of their own (`materials/landPage.ts`), packed as the card reads them. Every smaller copy keeps the share of leaves the first one has, or trees would get thinner with every step away from them.

## What it costs

SOON
