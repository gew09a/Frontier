# The first hour in Hollowdown

What somebody meets who gets off the coach from Briarvale: levels 11 to 14. The same measure as docs/vale-hour.md, and the same player.

**How it is measured.** The scripted player plays Briarvale to its end (`npx tsx tests/bots/valeHour.ts warrior 125 --save=me.json`) and gets off the coach with what he is then: his level (11), his things, his lessons and his log (`--land=hollowdown --as=me.json`, 75 minutes). Where the arrow leads was followed on a real server with the client's own tracking.

## Where we want to be

- He is sent against nothing that is two levels below him, but for the rest of a story he is in the middle of. The levels of the places stay as they are; only who is sent where may change.
- From the last page of Once Round to the first work in Hollowdown the arrow always has something to say.
- Something happens that nobody ordered at least every ten minutes; no walk of more than two minutes with nobody and nothing in sight.
- At most one death in ten minutes.

## The three worst things, measured on 24 December

1. **He was sent back below himself.** Every story there begins at level 8, and whoever has done everything in Briarvale is 11. Without errands, 57 of the 66 quests he was offered were two levels or more below him, 50 of them three or more.
2. **The arrow stopped** when the last page of Once Round was signed, when The Dawnhold Road was handed in, and at the third milestone.
3. **He walked** for 57 to 61 % of the hour, and once in the hour 18 to 21 minutes went by in which nothing happened by itself. South and east of Wethercross there was no event at all.

## Before and now

One run for each class with one seed. "Before" is 4549ac8e. Another seed moves the deaths by several, so one run says little about them.

| warrior, mage, ranger | before | now |
|---|---|---|
| quests offered, without errands | 26, 20, 20 | 16, -, - |
| - of these two levels or more below him | 23, 17, 17 | 1, -, - |
| - three or more | 20, 16, 14 | 0, -, - |
| quests done | 15, 14, 14 | 14, -, - |
| kills | 183, 173, 154 | 113, -, - |
| deaths in 75 minutes | 0, 3, 0 | 1, -, - |
| level 13 after | 35:59, 34:56, 36:33 | 35:49, -, - |
| level 14 after | 72:39, 67:12, 74:06 | 68:49, -, - |
| different things that nobody ordered | 5, 5, 5 | 9, -, - |
| longest without one | 21 min (53 to 75), 18 min (49 to 67), 18 min (56 to 75) | 15 min (10 to 26), -, - |
| stretches over 3 min without news | 7, longest 7:06, 6, longest 4:30, 7, longest 7:16 | 4, longest 5:46, -, - |
| walking, % | 61, 59, 57 | 64, -, - |
| fighting, % | 17, 17, 17 | 15, -, - |
| reading, % | 10, 9, 9 | 8, -, - |
| by waystone | 0, 0, 0 | 2, -, - |

"By waystone": how often the arrow sent him to a stone.

## The way

| after | the arrow said | now |
|---|---|---|
| the last page is signed | nothing | see Alda: The Dawnhold Road |
| The Dawnhold Road is handed in at Bram's | nothing | see Carter Bram: The Coach to Hollowdown |
| off the coach, at the third milestone | nothing | see Ilse Garrod, three steps away |
| Garrod's word to Maud Tansley | Wethercross, 550 m | the same |

## Rules

They hold in every country of the continent.

- What is two levels below somebody has no golden mark, is still in the list of whoever asks, and stands in the way of nothing: somebody of level 11 is told "The Keeper of Tolls" without having pulled down toll bars for level 8 first (`isPast`, `isNext` in shared/src/realm/tables.ts).
- Two things never grow old: errands, where one only has to speak to somebody, because they show the way; and the rest of a story he has taken a hand in, near or far, which stays marked to its end and in its order. Having carried a word is not a hand in it. Work that is posted again and again is no story.
- In a country that is above him nothing is different from the plain order of the quests. Nobody hears the second half while he is still at the first, and nothing is told that comes after a dungeon nobody can enter yet.
- When nothing in the log suits him, the arrow goes to the nearest person who has something for his level (`nextOffer`, client ui/logic/tales.ts).
- Where a waystone he has touched spares him 200 metres or more, the arrow goes to the stone, the line under it says which other one to ask for, and the list opens on that one (`byStone`, shared/src/continent/ways.ts).
- shared/test/onward.test.ts and client/test/stones.test.ts hold all this, for all sixteen countries.

## Who comes up on the way

Five short meetings (server world/realm/pieces/roadside.ts), told like those of Briarvale: half a minute, nothing to click, and one can walk on. `/event ewe`, `tape`, `men`, `pew`, `twenty`.

| where | who |
|---|---|
| between the milestone and Wethercross | a thief whom the sheep he has stolen comes after |
| near the White Ewe | a man who has been holding one end of a tape since Sunday |
| on the cart track to Nether Staithe | the men Nether Staithe has asked for |
| before Pennyfield | something wet that would like to stand next to somebody |
| at the gallows | a sergeant with an inspection at four, and nineteen men |

They stand where the scripted player really passed. Two of them stood on the way to Oxcombe at first, and in seven runs nobody came by.

## Still open

- **He walks as much as before.** His work lies further apart now that it is for his level, and the stones only help where he has been. What would help is something to ride.
- Oxcombe is not reached in these 75 minutes.
