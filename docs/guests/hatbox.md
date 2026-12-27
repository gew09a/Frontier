# hatbox: what leads from one country to the next

Two threads, both only in `tales/hatbox.ts` and `tales/onward.ts` of each country, with one import and one entry each in its `index.ts`. No people, places, enemies or things are new; everybody is named by id.

## The box

"To the Keeper of the Gate, at the end of the road. By hand." It has been a doorstep in Hollowdown for 26 years, because a coach may not take it. In every country:

- `hatbox` has nothing before it, so it can be taken up by somebody who has not carried it anywhere else.
- Two or three quests go from hub to hub in the order of their levels. Each country has a gate, and somebody who hopes that the box is for them.
- One of them is hard, with a rare reward.
- `hatbox_on` goes over the border, to whoever has the next country's `hatbox`.

What one learns on the way: a court sent it (Elderwood). The Letter Office in Dawnhold put it on the west coach instead of the east one; it was meant for the Gate at Midmost, which is on no map now (Dawnreach).

**The end, in the Riven (not written yet).** Nessa Hale was asked to mind the Gate for a fortnight, 26 years ago. In the box are a cap and a whistle: her relief. And the relief is whoever brings it.

## Quests onward

38 errands. 16 go over a border, so that every country is reached from another one; 22 go to villages of the first six countries that nobody spoke of. They ask for no fight, never go stale, and nothing waits for them.

## State

| Part | |
|---|---|
| Quests onward, all countries | written |
| The box, levels 8 to 26, six countries, 24 quests | written |
| The box, 24 to 37, Amberveldt to Frostmere, 19 quests | written |
| The box, 35 to 50 | next |

`packages/shared/test/hatbox.test.ts` holds the shape of both.

Three more errands are written and wait for their dungeons, so that nobody is sent to a door that is not there: `gone_on` (Hollowdown to Reedwick, for the Sunken Mill), `fridays_pot` (Thornglade to Rootholm, for Silkfall) and `one_chimney` (Gannet Haven to Wrackstead, for the Stormglass Light). Each comes in `onward.ts` once its dungeon is in.

## I need from the engine

**The arrow should ask the ones who send one abroad last.** `nextOffer` in `client/src/ui/logic/tales.ts` takes an errand as fitting any level, so somebody who stands next to a person with a border quest is pointed out of a country in which there is still work. It also goes by whose book a quest is in, not by where its giver stands, so a quest that begins with a neighbour (`sallowfen:further_down`, from Joan at the Staithe) is never pointed at from there. Wished for: go by `regionOf(t.giver)`, and add a distance larger than any country when the ender lives in another one. Written and tested once already, nine lines; can be handed in when wanted. Until then: the quests work, the arrow is only sometimes early.

## Unsure

- Nobody has played it by hand.
- Many of the 22 errands within a country may be said by the new threads inside the countries as well. Where that is so, the errand can go: nothing hangs on any of them.
