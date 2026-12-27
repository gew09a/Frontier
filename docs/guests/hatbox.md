# hatbox: what leads from one country to the next

Two threads, both only in `tales/hatbox.ts` and `tales/onward.ts` of each country, with one import and one entry each in its `index.ts`. No people, places, enemies or things are new; everybody is named by id.

## The box

"To the Keeper of the Gate, at the end of the road. By hand." It has been a doorstep in Hollowdown for 26 years, because a coach may not take it. In every country:

- `hatbox` has nothing before it, so it can be taken up by somebody who has not carried it anywhere else.
- Two or three quests go from hub to hub in the order of their levels. Each country has a gate, and somebody who hopes that the box is for them.
- One of them is hard, with a rare reward.
- `hatbox_on` goes over the border, to whoever has the next country's `hatbox`.

What one learns on the way: a court sent it (Elderwood). The Letter Office in Dawnhold put it on the west coach instead of the east one; it was meant for the Gate at Midmost, which is on no map now (Dawnreach). There is a whistle in it (Jadewater). A seat on the coach was paid for along with it (Frostmere). "N. Hale. A fortnight only. Somebody will come" (the Gloam). It is what a relief gets handed, so it was never for the Keeper (the Pale Waste). Her family, and how one is let go: by a tap, and for an evening, not for good (Cinderlands, Stormcrown, Wyrmspine).

**The end, in the Riven.** The relief is whoever brings the box. One minds the Gate for an evening, and Nessa Hale goes and sits in the chair that her nephew has kept for her. Then she comes back, because she wants to. She stays the Keeper, so `on_the_latch`, `wants_salt` and `round_once_more` fit before it and after it. The last quest (`hatbox_relief`) also waits for `a_fortnight`, because there she meets one for the first time.

## Quests onward

38 errands. 16 go over a border, so that every country is reached from another one; 22 go to villages of the first six countries that nobody spoke of. They ask for no fight, never go stale, and nothing waits for them.

## State

| Part | |
|---|---|
| Quests onward, all countries | written |
| The box, levels 8 to 26, six countries, 24 quests | written |
| The box, 24 to 37, Amberveldt to Frostmere, 19 quests | written |
| The box, 35 to 50, the Gloam to the Riven, 24 quests | written |

`packages/shared/test/hatbox.test.ts` holds the shape of both.

Three more errands are written and wait for their dungeons, so that nobody is sent to a door that is not there: `gone_on` (Hollowdown to Reedwick, for the Sunken Mill), `fridays_pot` (Thornglade to Rootholm, for Silkfall) and `one_chimney` (Gannet Haven to Wrackstead, for the Stormglass Light). Each comes in `onward.ts` once its dungeon is in.

## I need from the engine

**The arrow should ask the ones who send one abroad last.** `nextOffer` in `client/src/ui/logic/tales.ts` takes an errand as fitting any level, so somebody who stands next to a person with a border quest is pointed out of a country in which there is still work. It also goes by whose book a quest is in, not by where its giver stands, so a quest that begins with a neighbour (`sallowfen:further_down`, from Joan at the Staithe) is never pointed at from there. Wished for: go by `regionOf(t.giver)`, and add a distance larger than any country when the ender lives in another one. Written and tested once already, nine lines; can be handed in when wanted. Until then: the quests work, the arrow is only sometimes early.

## Unsure

- Nobody has played it by hand.
- The last quest of all pays a rare piece, like the other hard ones of the thread. Measured at level 50, twelve tries a wave, each wave by itself: any two who play well win all four, with 54 to 84 of 100 of their health left; one alone falls to the third. *On the Latch*, which pays an epic piece at the same ring, has a Warden whom no two of them beat once.
- Three people called Hale stood in three countries (Slagholm, Highanvil, Ballast). I made one family of them. If they were not meant to be one, say so.
- Many of the 22 errands within a country may be said by the new threads inside the countries as well. Where that is so, the errand can go: nothing hangs on any of them.
