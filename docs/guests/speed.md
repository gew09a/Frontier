# Speed on weak machines (`speed`)

Asked for by a player with a school Chromebook: quicker, without a poorer picture. Two changes, a commit each, in the client only.

## What is new

1. **What stands in front is painted first** (`render/order.ts`, `setOpaqueSort`, and inside the batches). A card works out the colour of a point only if nothing nearer is there already. The ground used to come before the houses that hide it. Now: what stands on the ground, then streets, ground, hills, and among equals the nearest first.
2. **A weak machine begins where it ended up the last time** (`adaptive.ts`). Quality "auto" gives things up one after the other until the machine keeps up, and it did so anew at every start. What it settled on, after half a minute without a change, is now kept for this card and this version of the game. Things come back by the same rules as before. It changes the first minute, not the pictures a second after it.

## Measured

Milliseconds for one whole picture in Briarvale, the same frozen moment drawn by both builds, medians. **There is no graphics card here: a program paints on the processor. Only the relation between before and after means anything**, and not how fast a Chromebook would be.

| | view | before | after | |
|---|---|---|---|---|
| Potato, 320x180 | square | 70 | 59 | -15% |
| | gate | 67 | 69 | +3% |
| | wood | 65 | 58 | -11% |
| | quarry | 63 | 70 | +12% |
| Low, 512x288 | square | 649 | 434 | -33% |
| | gate | 671 | 484 | -28% |
| | wood | 526 | 432 | -18% |
| | quarry | 737 | 684 | -7% |
| Auto, everything on, 640x360 | square | 1932 | 1547 | -20% |
| | gate | 2514 | 2050 | -18% |
| | wood | 2561 | 2443 | -5% |
| | quarry | 2997 | 2775 | -7% |

- **Potato stays the cheapest by far:** 58 to 70 ms against 432 and more for Low. It gains little, because its shaders are short: square and wood are quicker, the quarry is slower in each of three runs (6 to 12%), the gate went both ways. The script's own share is the same as before to within 0.1 ms, so no slow processor pays for it.
- **The same picture:** Potato differs in 0 or 1 of 57,600 points, Low in 2 to 21 of 147,456, Auto in 5 to 73 of 230,400.
- Second start of a machine that gave its shadows up: 64 shader programs are built instead of 138. Measured before the move to the newest `source`.

## Not measured

A real graphics card and a real Chromebook. Tile-based cards, as in many small machines, sort out hidden points by themselves and would gain less. Only Briarvale was timed this time.
