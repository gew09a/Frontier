# The Sallowfen, 12 to 18: one light

## Five minutes, for whoever wants to look himself
1. `/page 1 sallowfen` in the chat puts you on the bridge at Reedwick, level 12, before Nib Lantern, who counts. F: "The light in the south, night 1 of 14" stands over what she says.
2. After dark a light goes up in the south, stays up for as long as it takes to say one thing, and goes down. Go to the edge of the village at night and look south, over the wood: every minute and a half it is up for a quarter of a minute, and for everybody at the same moment. Between the houses, or with a tree before one's nose, one does not see it; a few steps to the side are enough.
3. Each of them has another word for it: a barge, a robber's lamp, a moth, marsh gas, the shine on a window or a dead man with a candle. Each time you go and look, where that one lives, and each time it goes up again.
4. `/page <1 to 14> sallowfen` goes to any of them, with everything before it done and you of the right level. Your quests of the Sallowfen are set back for it, nothing else.
5. The best four: `/page 6` (Bella's good sheet on a pole, out on the Give, held up until somebody looks), `/page 7` (the man who thought that it was his window), `/page 10` (what the light has been asking for these ninety years), `/page 13` (you light the tower, and hold the door).
6. After page 13 stay where you are, or go up anywhere: her light stays up, and eight villages answer it, one after the other. It is so from then on, for you.
7. `/event low`, `hush`, `plank`, `corner`, `soup`: five things one can lend a hand with. The tide is coming, a congregation that nobody may disturb, a house that gets one plank higher, four corners of a door with somebody on it, and chairs.
8. Whoever has been on his own for five or six minutes is looked for by one of twenty-four people. `/event piano`, `ham`, `glove`, `string`, `loaf`, `cow`, `eleven`, `backwards`, and in the south from 16 on `tilltea`, `saw`, `pleasure`, `words`, `fainting`, `steeple`, `bucket`, `small`.
9. The way to the Sunken Mill begins at the Stilts, at 16: Bet Basin keeps the coats of those who went to sea.
10. At 18 Nib counts the lights, and there is one too many, in the north. That one does not ask. It is the way to Skerrow.

## The way, page by page

| page | from, to | level | beside it, on the first pass |
|---|---|---|---|
| 1 | Nib Lantern to the Reeve, Reedwick | 12 | A Green Door, There's a Bull in Longreed, Company for Bernard, Entered as Timber |
| 2 | Wilkin Halfdoor, the Drift | 12 | |
| 3 | the Reeve, Hurry Bend | 13 | Helped to Rest; from Nan Tiller, whose rope they took: It's Bound to Be Blackmail, Ask After Their Aunts, and Pike Hurry |
| 4 | Dribble, Lantern Island | 14 | |
| 5 | Ambrose Tallis-Vane to Dorcas Mudge, the Cuttings | 14 | If It's Got Eyelashes |
| 6 | Harriet, Mudhaven and the Give | 15 | Never Yet |
| 7 | Caleb Banister, the Reeve's Folly | 15 | The Wrong Window |
| 8 | Ansel Oar, the Posts | 16 | A Good Likeness |
| 9 | Mercy Kettle, the Stilts and the Standing Wood | 16 | A Year and a Day, and with it the way to the Mill |
| 10 | Ines Marchbanks, the Waiting and the Keeping | 17 | My Dear Brother, from Matthias Orne on the Bar |
| 11 | Prudence Halfdoor, Old Reedwick | 17 | |
| 12 | Hal Ladder, the Stopped Mouths | 18 | By Daylight |
| 13 | Caleb, the Folly once more | 18 | |
| 14 | Nib, and over the border to Isa in Skerrow | 18 | |

- **On the first pass there is the page, and one thing beside it.** Everything else a place has to tell opens two pages later, for whoever comes by again: about forty pieces, and most of the camps of the Host. With all of it at once nobody of eighteen had come further than page 9.
- **The enemies of a place are of the level of its page.** Whoever comes in at 14 begins on page 4, whoever comes at 16 at the Posts: nobody is sent two levels below himself.
- **The page comes first where whoever has it stands** (client ui/tracking.ts), in all countries. What the same person has beside it he says first.
- **Whoever is alone is looked for** (server world/vale/pieces.ts, `roams`): five and a half minutes on foot without anybody, and somebody of that country comes up, the one who lives nearest of those he has not met. For a minute he waits until nothing else is about. Never in a camp of the Host.

## Measured

Eighteen evenings each time, on foot: warrior, mage and ranger, three seeds each, once coming from Hollowdown at 12 and once at 14, with whatever they had in their logs. "Before" is the morning of 27 December, "now" is c7c5fc739. What a level should take is in docs/LEVELS.md.

| | from 12: wanted | before | **now** | from 14: wanted | before | **now** |
|---|---|---|---|---|---|---|
| **minutes a level, on average** | 19.6 | 30.3 | **20.2** | 19.9 | 32.1 | **22.3** |
| 12 to 13 | 18.7 | 28.4 | 20.9 | | | |
| 13 to 14 | 19.1 | 34.5 | 20.1 | | | |
| 14 to 15 | 19.4 | 30.8 | 16.9 | 19.4 | 31.5 | 22.9 |
| 15 to 16 | 19.8 | 27.5 | 20.9 | 19.8 | 29.7 | 22.4 |
| 16 to 17 | 20.1 | nobody got there | 20.0 | 20.1 | 35.2 | 22.0 |
| 17 to 18 | 20.5 | nobody got there | 22.3 | 20.5 | nobody got there | 21.9 |
| **how far he comes in the thread** | the tower lit | there was none | **the tower lit, nine of nine** | the tower lit | there was none | **the tower lit, nine of nine** |
| things nobody ordered | 17 | 5 to 8 | 26 to 32 | 15 | 7 to 8 | 20 to 25 |
| longest without one, minutes | 10 | 34 to 101 | 13 to 32 | 10 | 36 to 48 | 12 to 26 |
| deaths, one in so many minutes, at the worst | 12 | 13 | 25 | 12 | 14 | 21 |
| reading, % | 12 | 4 to 8 | 11 | 12 | 8 to 9 | 10 to 12 |
| offered two levels above him | 0 | 3 to 11 | 0 | 0 | 0 | 0 |
| offered two levels below him | 0 | 0 to 1 | 3 to 9 | 0 | 4 to 6 | 6 to 11 |

"Before" was played for 140 and 110 minutes, "now" for 175 and 150, so the number of things nobody ordered is not quite like for like.

**What does not pass:**
- **Whoever comes in at 14 is an eighth too slow,** a tenth is allowed. Every single level is within its quarter. The pages from the Cuttings to the Keeping have been paid a little better since; that has not been measured.
- **The longest while without anybody is over ten minutes in every evening,** mostly once or twice, on the last pages, where he fights in the Stopped Mouths or has met nearly everybody.
- **Three to eleven of the pieces he is offered lie two levels below him.** They are what the villages have beside the pages, and the arrow does not lead there. Whoever comes in at 14 skips page 2, and five of nine skip page 5 as well.
- **The last page comes at 19** and not at 18, and from 18 to 19 he takes 28 minutes where 20.8 are wanted: by then the work left over is too little for a whole level.
- **He walks for 54 to 61 % of the time,** on foot.

# The first hour, as it was on 24 December

What somebody meets who goes down the river instead of up into the wood: levels 14 to 16. The same measure as docs/down-hour.md and docs/elder-hour.md, and the same player.

**How it is measured.** He has what he had after 75 minutes of Hollowdown, level 14 (`--land=sallowfen --as=me.json`), starts at the third milestone and plays 75 minutes. Joan Keel in Nether Staithe sends one here from 12 on (The Ones I Don't Catch). Three classes, three seeds each, on foot. "Before" is 2be388cb; between the two the player has learned a little (docs/down-hour.md, the pace).

| | warrior: before | now | mage: before | now | ranger: before | now |
|---|---|---|---|---|---|---|
| **deaths in 75 minutes** | 4, 3, 7 | **3, 2, 3** | 9, 7, 7 | **5, 3, 2** | 2, 9, 3 | **2, 2, 3** |
| - of these in camps of the Host | 2, 1, 2 | 2, 2, 2 | 2, 2, 2 | 3, 2, 2 | 1, 2, 2 | 2, 2, 2 |
| quests done | 12, 11, 10 | 12, 11, 12 | 10, 12, 11 | 11, 14, 13 | 11, 9, 10 | 12, 11, 12 |
| **different things that nobody ordered** | 2, 2, 2 | **10, 10, 9** | 1, 1, 1 | **7, 7, 8** | 1, 1, 1 | **8, 8, 8** |
| longest without one, minutes | 45, 34, 44 | 19, 15, 21 | 46, 40, 38 | 16, 20, 12 | 43, 41, 50 | 18, 15, 15 |
| level 15 to 16, minutes | 28, 26, 29 | 24, 27, 27 | 32, 30, 26 | 25, 26, 24 | 28, 32, 30 | 21, 24, 29 |
| walking, % | 59, 57, 55 | 59, 59, 59 | 53, 59, 56 | 60, 59, 62 | 62, 60, 59 | 63, 63, 62 |

## What was done then

No fight number, no place, no track.

- **Whoever is about is about alone,** in the open and in the camps, in the whole fen; elvers come in threes. At Hurry Bend two hurriers and a grappler stood together at every fire, and that is where he fell most.
- **Named ones** have nobody beside them, and call for help only when there is more than one against them.
- **The low post, the hung bell, Dribble and Wenna** are set upon by one, and one, and one. For more there are more (docs/elder-hour.md).
- **One to Ten,** the first thing one hears at the bridge, leads to Fort Leech. That is for two or three at 15 and is offered at 15, and not at 13.
- **Eight people on the way.** There was nobody in the whole fen.

## Who comes up on the way

Told like those of the Elderwood (server world/realm/pieces/fenside.ts), from level 11 on: half a minute, nothing to click, and one can walk on.

| `/event` | where | who |
|---|---|---|
| `name` | on the road in, before Reedwick | a boy with a net, who has to catch his sister's name |
| `chair` | between Reedwick and the Drift | a man with a chair that is not his for a year and a day |
| `acre` | between Reedwick and Longreed | a gentleman of the Dry Land Company, in somebody's parlour |
| `boards` | between Reedwick and Hurry Bend | a man from Mudhaven, who never stops |
| `toes` | between Longreed and the Bellwater | somebody in a clean apron, who writes labels |
| `ears` | between Hurry Bend and the Waiting | a woman with a drawing |
| `face` | between Hurry Bend and the Posts | a man who is having his post carved at four |
| `nearly` | between the Waiting and the Keeping | a man who has been kept |

They stand where the scripted player really passed.

## Still open

- **Fort Leech.** Nineteen of the twenty-five who still fall do so in a camp of the Host, two in every hour: the player goes in alone, twice, whatever is written there.
- Fifteen to twenty minutes still go by once in the hour in which nothing happens by itself; ten were the goal.
- He walks for 60 % of the hour, on foot.
- The second half, from 16 on, follows the same rule and has not been measured.
