# The first hour in Hollowdown

What somebody meets who gets off the coach from Briarvale: levels 10 to 14. The same measure as docs/vale-hour.md, and the same player.

**How it is measured.** The scripted player plays Briarvale to its end (`npx tsx tests/bots/valeHour.ts warrior 125 --save=me.json`) and gets off the coach with what he is then: his level, his things, his lessons and his log (`--land=hollowdown --as=me.json`, 75 minutes). Where the arrow leads was followed on a real server with the client's own tracking.

## Where we want to be

- He is sent against nothing that is two levels below him. The levels of the places stay as they are; only who is sent where may change.
- From the last page of Once Round to the first work in Hollowdown the arrow always has something to say.
- Something happens that nobody ordered at least every ten minutes; no walk of more than two minutes with nobody and nothing in sight.
- At most one death in ten minutes.

## The way

| after | the arrow says, until 24 December | now |
|---|---|---|
| the last page is signed | nothing | see Alda: The Dawnhold Road |
| The Dawnhold Road is handed in at Bram's | nothing | see Carter Bram: The Coach to Hollowdown |
| off the coach, at the third milestone | nothing | see Ilse Garrod, three steps away |
| Garrod's word to Maud Tansley | Wethercross, 740 m | the same |

**Rules** (they hold in every country of the continent):
- What is two levels below somebody has no golden mark, is still in the list of whoever asks, and stands in the way of nothing: somebody of level 11 is told "The Keeper of Tolls" without having pulled down toll bars for level 8 first (`isPast`, `isNext` in shared/src/realm). Nobody out there is only present after some other quest, so no tale loses anybody by it.
- Errands, where one only has to speak to somebody, never grow old. They show the way from place to place.
- When nothing in the log suits him, the arrow goes to the nearest person who has something for his level (`nextOffer`, client ui/logic/tales.ts).
- shared/test/onward.test.ts holds this for all sixteen countries at each of their levels.

