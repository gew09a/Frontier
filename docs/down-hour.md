# Hollowdown, 10 to 14: one walk

## Five minutes, for whoever wants to look himself
1. `/page 1 hollowdown` in the chat puts you at the coach stop, level 10, before Ilse Garrod. F: she gives you a stick. Over it stands "The clerk's stick, notch 1 of 11".
2. That stick is the way through the country, as the book was in Briarvale: at each door somebody cuts one notch and says where the next door is. Four for what is gone, then it is turned over, and six for what the river has brought.
3. `/page <1 to 11> hollowdown` goes to any of them, with everything before it done and you of the right level. Your quests of Hollowdown are set back for it, nothing else.
4. The best three: `/page 2` (High Fold, then through the Sheepwalks to the White Ewe, and under her), `/page 6` (the Sexton's boy, who is sixty-one, at Pennyfield), `/page 10` (what the bell counts, at the abbey door).
5. The arrow goes to the next notch as soon as you have it. Work on the way is offered where you are, not across the county: three or four pieces at a time, all in the same place.
6. Whoever comes out of Briarvale at 10 or 11 begins at the first notch. Nothing there is two levels below him any more: the first places are for 10 and 11 now, they were for 8 and 9.
7. `/event knock`, `parish`, `tenor`: a door in the open, a book in the wind, and three ringers who are one short (when the third of them has jumped, it is your turn). `/event hedge`, `husband`, `dog`, `purple`, `wether`, `twopence`: people who look for whoever is alone. Stand still, or walk on.
8. The last notch is with Maud Tansley. She splits the stick and gives you the thicker half, a trinket for each class that nobody else has.
9. She sends you on: Joan Keel for the Sallowfen, Ned Ostler for the Elderwood.
10. What is not new yet: the land itself. It is being shaped anew, and the places are looked at and dressed after that.

## The way, notch by notch

Levels of the quests; the places are for the same or one more. In brackets what can be done beside it. `page` on a tale makes it a notch.

| notch | from, to | level | work on the way |
|---|---|---|---|
| 1 Yan | Ilse Garrod to Gaffer Noakes, High Fold | 10 | Nine Hundred Short, Yan Tan Tethera, What Dogs Won't Do, all three in the Sheepwalks; Grey Nan |
| 2 Tan | Rosamund to Lucian Frye, the White Ewe | 10 | The Ewe on the Hill, The Notes Stop and Whose Turn It Is, both down in the Underfold |
| 3 Tethera | Frye to Maud Tansley, Wethercross, through the Long Hedges | 11 | Ninety-Three and a Dog on the way; A Penny for the Hedge, Counterfeit Tolls, What They Took for It in one go; The Keeper of Tolls |
| 4 Methera | Abel Crouch to Josse Tully, Gallows Rise | 12 | The Same Salt, Who Wastes Nothing |
| 5 Pip | Maud to Joan Keel, Nether Staithe; on the way down five grates at the mills | 13 | A Penny Each, Churchgoers, Rung Once for the Living, all in the Osiers |
| 6 Sethera | Sister Philippa to Wilmot Pease, Pennyfield | 13 | Very Full and Very Light, Paid in Full |
| 7 Lethera | Wilmot to Enoch Trow, the Barge Graves | 13 | Lamps on the Wrong Bank, Forty Hundredweight (Low Water) |
| 8 Hovera | Philippa to Nan Withy, the Old Bed | 14 | the marks in the stakes; Read Them Their Names |
| 9 Dovera | Martin Slype, to the abbey water | 14 | he walks, and one walks before him |
| 10 Dek | Martin to Philippa, by the abbey door | 14 | Forty-One; then The Abbot's Bell, the Drowned Abbey |
| 11 | Philippa to Maud | 14 | home |

- **What is elsewhere waits.** Oxcombe, the Home Farms, the Prize Field, the Tor, the Nine Aunts, the camps of the Host and the boards are off the way. Their quests are for 13 and 14 now and are told when the walk is over, or when one comes by again. Until 27 December all of it was offered at the first doors, and after an hour the scripted player was still going to and fro round High Fold.
- **The page leads.** With the next notch in hand it counts as less than half as far as it is (`leads`, client ui/logic/tales.ts), so that nobody turns off for work that lies a few steps nearer the other way. Only out in the world; Briarvale is as it was.
- **"By Hand"** (the hatbox, tales/hatbox.ts, not ours) goes through the same doors: the Long Hedges, Penn, Tully, Joan, the abbey, Philippa.

# The first hours, measured

What somebody meets who gets off the coach from Briarvale. The same measure as docs/vale-hour.md, and the same player. The table of 27 December comes first; what stands below it was written on 24 and 25 December, before there was a thread.

## The walk, 27 December, on the new land

Three classes, three seeds each, on foot, 125 minutes from level 10 (`valeHour.ts <class> 125 --land=hollowdown --level=10 --alone`; `--alone`: he leaves the camps of the Host to two or three, as they say themselves). "Before" is 79a26d3ec, before there was a thread, one run for each class. "Now" is 3563407a1.

| | before: warrior, mage | now: warrior | mage | ranger |
|---|---|---|---|---|
| 10 to 11, minutes (18 wanted) | 27, 13 | 18, 19, 16 | 20, 19, 19 | 16, 17, 20 |
| 11 to 12 (18) | 18, 25 | 16, 14, 14 | 12, 15, 13 | 16, 15, 14 |
| 12 to 13 (19) | 19, 17 | 15, 19, 22 | 20, 16, 24 | 25, 23, 19 |
| 13 to 14 (19) | not in 90 minutes, 28 | 19, 17, 16 | 21, 16, 17 | 16, 17, 16 |
| **10 to 14 (74)** | | **68, 69, 69** | **72, 66, 73** | **73, 72, 68** |
| 14 to 15 (19) | | 13, 17, 16 | 19, 20, 26 | 16, 15, 20 |
| 15 to 16 (20) | | 19, 24, 22 | 19, 18, 13 | 22, 20, 16 |
| quests done | 20 in 90 min., 19 in 90 | 39, 40, 38 | 38, 38, 37 | 36, 36, 38 |
| deaths in 125 minutes | 0, 3 in 90 | 1, 0, 0 | 1, 2, 0 | 0, 0, 0 |
| different things nobody ordered | | 22, 22, 22 | 21, 24, 20 | 21, 24, 23 |
| longest without a new one, 10 to 14, minutes | | 9, 13, 11 | 16, 9, 12 | 10, 8, 11 |
| longest without any, 10 to 14, minutes | | 6, 7, 8 | 8, 7, 8 | 7, 7, 7 |
| walks of over a minute with nobody and nothing in sight | | 0 | 0 | 0 |
| walking, % | 53, 49 | 56 to 59 | 53 to 57 | 59 to 62 |
| reading, % | 12, 11 | 13, 14 | 13, 14 | 13, 14 |

"Any" counts those as well who come by a second time, the goose for instance. After 14 it is 6 to 11 minutes, and 9 to 19 to the next new one: by then he has met nearly everybody.

**Whoever comes at 11,** as most do out of Briarvale, has it even as well (one ranger, one evening of 100 minutes, not three): 20, 25, 17 and 16 minutes for the levels up to 15, 31 quests, no death, 20 things nobody ordered and never more than nine minutes until the next new one.

**What made the difference to the morning of the same day** (11 to 13 things nobody ordered in 110 minutes, and up to 37 minutes without a new one):
- **Whoever is on his own is looked for.** Eleven people of Hollowdown go about the country, and when somebody has walked alone for five and a half minutes, the one of them who lives nearest comes up to him (`roams`, vale/pieces.ts).
- **Three with something to do:** a door in the open, the leaves of a parish book in the wind, and three ringers without a bell who are one short.
- **Where they are met is worked out from the ways** (pieces/lay.ts), and no longer written down as a spot. It holds when a place moves.

**Not there yet:**
- **Reading is 13 to 14 %,** and not under 12: he does twice as many quests in the same time. Briarvale has 13 to 15 % and is liked as it is, so the texts stay as long as they are. The words alone are 10 %.
- **After the walk** he is 16, and what is left in the country is for 14. That is told as something he may do, not as the way.
- **The last notch and the Abbey itself** are not in these runs.


**How it is measured.** The scripted player plays Briarvale to its end (`npx tsx tests/bots/valeHour.ts warrior 125 --save=me.json`) and gets off the coach with what he is then: his level (11), his things, his lessons and his log (`--land=hollowdown --as=me.json`, 75 minutes). Where the arrow leads was followed on a real server with the client's own tracking.

## Where we want to be

- He is sent against nothing that is two levels below him, but for the rest of a story he is in the middle of. The levels of the places stay as they are; only who is sent where may change.
- From the last page of Once Round to the first work in Hollowdown the arrow always has something to say.
- Something happens that nobody ordered at least every ten minutes; no walk of more than two minutes with nobody and nothing in sight.
- At most one death in twelve minutes, for every class.

## The three worst things, measured on 24 December

1. **He was sent back below himself.** Every story there begins at level 8, and whoever has done everything in Briarvale is 11. Without errands, 57 of the 66 quests he was offered were two levels or more below him, 50 of them three or more.
2. **The arrow stopped** when the last page of Once Round was signed, when The Dawnhold Road was handed in, and at the third milestone.
3. **He walked** for 57 to 61 % of the hour, and once in the hour 18 to 21 minutes went by in which nothing happened by itself. South and east of Wethercross there was no event at all.

## Before and now

One run for each class with one seed. "Before" is 4549ac8e. Another seed moves the deaths by several, so they have a table of their own below.

| warrior, mage, ranger | before | now |
|---|---|---|
| quests offered, without errands | 26, 20, 20 | 15, 17, 18 |
| - of these two levels or more below him | 23, 17, 17 | 1, 1, 3 |
| - three or more | 20, 16, 14 | 0, 0, 0 |
| quests done | 15, 14, 14 | 12, 14, 15 |
| kills | 183, 173, 154 | 117, 106, 100 |
| deaths in 75 minutes | 0, 3, 0 | 1, 2, 1 |
| level 13 after | 35:59, 34:56, 36:33 | 34:07, 33:35, 33:02 |
| level 14 after | 72:39, 67:12, 74:06 | 69:27, 71:03, 66:44 |
| different things that nobody ordered | 5, 5, 5 | 8, 10, 8 |
| longest without one | 21 min (53 to 75), 18 min (49 to 67), 18 min (56 to 75) | 15 min (10 to 26), 14 min (11 to 25), 16 min (58 to 75) |
| stretches over 3 min without news | 7, longest 7:06, 6, longest 4:30, 7, longest 7:16 | 5, longest 5:23, 2, longest 4:09, 6, longest 4:40 |
| walking, % | 61, 59, 57 | 66, 63, 66 |
| fighting, % | 17, 17, 17 | 16, 14, 14 |
| reading, % | 10, 9, 9 | 7, 9, 9 |
| by waystone | 0, 0, 0 | 2, 3, 4 |

"By waystone": how often the arrow sent him to a stone.

## Deaths

Sent against people of his own level he died more often: in 75 minutes the mage fell 6 to 8 times. Two of the same level at once are more than she can do, and most of what stood about there stood in pairs. No fight number was touched:

- Up to level twelve whoever stands about in the open stands alone. Pairs keep to the camps, and to the river below the ferry.
- Whoever has a name has thirty metres to himself (`NAMED_ROOM`, realm/cell.ts, in every country). Mag Harrow has sent her man away.
- "Rung Once for the Living" brings four visitors in three waves, one, one and two, where it brought seven.
- The marksman of a toll gate stands out of his captain's earshot. "It Fits", which is for level 13, is offered from level 12, and not from 11.

Three runs for each class, 75 minutes each:

| deaths | before (a4a7da96) | now |
|---|---|---|
| warrior | 2, 2, 0 | 1, 1, 0 |
| mage | 8, 6, 6 | 2, 1, 0 |
| ranger | 2, 3, 3 | 1, 0, 0 |

Level 14 is reached within the 75 minutes in all eighteen. Two of the six who still fell did so in Cold Shears, which is meant for three.

## The pace, 25 December

A level took 34 to 37 minutes here and 20 to 28 in the Elderwood after it. The minutes of an hour, errand by errand, nine runs on foot: 46 for work, **23 for handing it in, over 5.8 kilometres**, 4 for people with something new. What cost most was going back: nine hundred metres to the water bailiff with the lamps put out, nine hundred out again for the bills of the same people, and back again.

The scripted player was sent to the first letter on a list instead of the nearest, stood with a drawn bow behind a tree, and did not rest between two ghouls. He does now what the arrow says and what anybody does. "Before" is therefore measured again with the player as he is now (b5511099), and a part of the 34 to 37 minutes was his.

Three classes, three seeds each.

| | on foot: before | now | on a horse: before | now |
|---|---|---|---|---|
| **level 12 to 13, minutes** | 25 to 32, mean 30 | **19 to 24, mean 22** | 25 to 32, mean 28 | **19 to 22, mean 21** |
| **level 13 to 14** | 29 to 37, mean 32 | **25 to 33, mean 29** | 25 to 32, mean 29 | **23 to 32, mean 28** |
| quests done in 75 minutes | 12 to 15 | 17 to 19 | 12 to 17 | 19 or 20 |
| deaths, warrior | 0, 0, 0 | 0, 0, 0 | 2, 0, 2 | 0, 4, 0 |
| deaths, mage | 3, 3, 6 | 0, 0, 0 | 2, 5, 2 | 2, 1, 2 |
| deaths, ranger | 1, 2, 0 | 2, 0, 2 | 1, 2, 2 | 0, 0, 0 |
| walking, % | 60 to 65 | 58 to 62 | 56 to 63 | 53 to 60 |
| reading, % | 7 to 9 | 11 to 14 | 8 to 11 | 12 to 14 |

Ten of the thirteen who still fell did so in a camp of the Host.

**What was done.** No fight number, no place, no track.

- **The next piece of work is where the last one was.** Enoch Trow, skipper of the eleventh barge, sits beside what is left of his, at the Barge Graves. He hears that the lamps are out, wants the bills, and knows where Jess is: three pieces of work, one way there and one back. The hangman hears what the sexton wants to know about Gallows Rise, and has three for the same hill.
- **What lies on the way is offered on the way.** The candles for Sister Philippa go down to the river with the word for Joan Keel, and not after it. The slips from Pennyfield can be fetched with the graves that are opened there.
- **The east side of the river opens at 12,** when the slips are handed in, and not after everything that has to do with the barges. The Old Bed, the abbey water, the Home Farms and Oxcombe lie close to each other, and he was there for the last ten minutes at best.
- **Long ways that pay little come where one is anyway:** the Corn Lady and the hangman's hats at 13. The bailiff's second book is for 10.
- **Whoever stands about on the lower river stands alone** down to the abbey, in the camps too, and Martin and Edie are set upon by one at a time.
- **Named ones call for help only against more than one.** Alone, at 12, a mage never got the better of Mother Midden and won one fight in five against Jess, and it was always the second one who decided it.
- **Camps of the Host** are offered from their own level on, in every country, and say that they are for two. Cold Shears and Tallow Keep wait for 14.

Two faults came to light on the way, both in every country:

- **Somebody who is walked home was set upon among the houses,** where nothing hostile can go. The last of them ran to and fro outside, nobody could touch him, and the walk stood still for six minutes. Waves come now only where the way is open.
- **What one has outgrown took room in the log.** Seven quests of the last country were in everybody's when he came into the next, and with twenty he was full again. Now they stay in it and do not count (`roomTaken`, realm/tables.ts).

"She Counts People Now" sent him to the sexton first, with nothing to tell him. That comes last now.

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

- **He still walks for more than half of the time,** and a horse takes only three or four points off that: on the open downs something jumps at him every minute or two, and he is off it again.
- Level 12 is quick now. If that is too quick, the hangman's second piece of work can wait for 13.

