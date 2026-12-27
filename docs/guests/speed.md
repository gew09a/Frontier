# Speed on weak machines (`speed`)

Asked for by a player with a school Chromebook: quicker, without a poorer picture. Two changes, a commit each, in the client only.

## What is new

1. **What stands in front is painted first** (`render/order.ts`, `setOpaqueSort`, and inside the batches). A card works out the colour of a point only if nothing nearer is there already. The ground used to come before the houses that hide it. Now: what stands on the ground, then streets, ground, hills, and among equals the nearest first.
   Land comes late, with one exception: the piece one stands on comes before everything if it rises more than 6 m above the eye. In a hollow, such as the quarry, that slope hides a whole wood. Without the exception the quarry was a fifth slower than before, and in one measurement far more.
2. **A weak machine begins where it ended up the last time** (`adaptive.ts`). Quality "auto" gives things up one after the other until the machine keeps up, and it did so anew at every start. What it settled on, after half a minute without a change, is now kept for this card and this version of the game. Things come back by the same rules as before. It changes the first minute, not the pictures a second after it.

## Measured

**There is no graphics card here: a program paints on the processor. Only the relation between before and after means anything**, and not how fast a Chromebook would be.

**Points painted for each point of the picture.** This is a count, not a time, so it comes out the same on every run. 28 views of Briarvale: four known ones and 24 taken from all over it.

| | Potato, before | after | Low, before | after |
|---|---|---|---|---|
| square | 2.49 | 1.46 | 2.77 | 1.45 |
| gate | 1.70 | 1.43 | 2.02 | 1.49 |
| wood | 1.92 | 1.44 | 2.18 | 1.50 |
| quarry | 1.56 | 1.42 | 1.71 | 1.43 |
| mean of all 28 | 1.70 | 1.36 | 2.01 | 1.44 |

In none of the 28 is it more than before.

**Milliseconds for one whole picture** in the running game, 1366x768, with everything that goes with it:

| | Potato, before | after | | Low, before | after | |
|---|---|---|---|---|---|---|
| square | 236 | 206 | -13% | 1943 | 1188 | -39% |
| gate | 222 | 190 | -15% | 1703 | 1264 | -26% |
| wood | 173 | 153 | -12% | 837 | 650 | -22% |
| quarry | 161 | 153 | -5% | 2222 | 2019 | -9% |

Potato: mean of two rounds. Low: one round, the quarry the median of three. Low swings by a tenth and more between runs that lie further apart, so read a small difference there as "the same".

**The quarry with everything on** ("high") is not quicker: 4456 and 4477 before, 4699 now (one round), which is 5% more and may be noise. Without the exception for the slope it was 5386, and 2651 on Low. The other places were not timed on "high".

- **Potato stays the cheapest by far.** The script's own share did not change beyond the noise, nor did the number of draw calls.
- **The same picture:** before the exception for the slope was made, Potato differed in 0 or 1 of 57,600 points, Low in 2 to 21 of 147,456, Auto in 5 to 73 of 230,400. What is nearer wins in any order, so the exception cannot change that.
- Second start of a machine that gave its shadows up: 64 shader programs are built instead of 138. Measured before the move to the newest `source`.

## Not measured

A real graphics card and a real Chromebook. Tile-based cards, as in many small machines, sort out hidden points by themselves and would gain less. After the exception for the slope only Briarvale was timed; it touches no other land.
