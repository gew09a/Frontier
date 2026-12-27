# The Sallowfen, 12 to 18: one light

## Five minutes, for whoever wants to look himself
1. `/page 1 sallowfen` in the chat puts you on the bridge at Reedwick, level 12, before Nib Lantern, who counts. F: "The light in the south, night 1 of 15" stands over what she says.
2. After dark a light goes up in the south, stays up for as long as it takes to say one thing, and goes down. Look over the roofs to the south at night: every minute and a half, and for everybody at the same moment.
3. Each of them has another word for it: a barge, a robber's lamp, a moth, marsh gas, the shine on a window, a dead man with a candle, a heron. Each time you go and look, where that one lives, and each time it goes up again.
4. `/page <1 to 15> sallowfen` goes to any of them, with everything before it done and you of the right level. Your quests of the Sallowfen are set back for it, nothing else.
5. The best four: `/page 6` (Bella's good sheet on a pole, out on the Give, held up until somebody looks), `/page 7` (the man who thought that it was his window), `/page 11` (what the light has been asking for these ninety years), `/page 14` (you light the tower, and hold the door).
6. After page 14 stay where you are, or go up anywhere: her light stays up, and eight villages answer it, one after the other. It is so from then on, for you.
7. `/event low`, `hush`, `plank`, `corner`, `soup`: five things one can lend a hand with. The tide is coming, a congregation that nobody may disturb, a house that gets one plank higher, four corners of a door with somebody on it, and chairs.
8. Whoever has been on his own for five or six minutes is looked for by one of sixteen people. `/event piano`, `ham`, `glove`, `string`, `loaf`, `cow`, `eleven`, `backwards` are some of the new ones.
9. The way to the Sunken Mill begins at the Stilts, at 16: Bet Basin keeps the coats of those who went to sea.
10. At 18 Nib counts the lights, and there is one too many, in the north. That one does not ask. It is the way to Skerrow.

## The way, page by page

| page | from, to | level | work on the way |
|---|---|---|---|
| 1 | Nib Lantern to the Reeve, Reedwick | 12 | A Green Door, There's a Bull in Longreed |
| 2 | Wilkin Halfdoor, the Drift | 12 | Company for Bernard, Entered as Timber, then Item Forty |
| 3 | the Reeve, Hurry Bend | 13 | Helped to Rest; from Nan Tiller, whose rope they took: It's Bound to Be Blackmail, The Same Day, The Collection |
| 4 | Dribble, Lantern Island | 14 | He Says Hush, A Question About the Sitting; the Bellwater beside it |
| 5 | Ambrose Tallis-Vane to Dorcas Mudge, the Cuttings | 14 | Land in Prospect, If It's Got Eyelashes, Brown Side Up, An Awkward Shape |
| 6 | Harriet, Mudhaven and the Give | 15 | Never Yet, Two Little Holes, The Other Boot, Ask After Their Aunts |
| 7 | Caleb Banister, the Reeve's Folly | 15 | The Wrong Window |
| 8 | Ansel Oar, the Posts | 16 | A Good Likeness, Three Cuts and a Turn, Any Against |
| 9 | Bet Basin, the Stilts and the Standing Wood | 16 | A Plank a Year, How High's That?, For the Heron; A Year and a Day, and with it the way to the Mill |
| 10 | Mercy Kettle, the reeds | 16 | |
| 11 | Ines Marchbanks, the Waiting and the Keeping | 17 | Kept, Fine as Flour at the Millpool, The Living Too; from Matthias Orne on the Bar My Dear Brother and The Lean |
| 12 | Prudence Halfdoor, Old Reedwick | 17 | Not Enough Shelves |
| 13 | Hal Ladder, the Stopped Mouths | 18 | By Daylight, It Was Lent |
| 14 | Caleb, the Folly once more | 18 | |
| 15 | Nib, and over the border to Isa in Skerrow | 18 | |

- **The work of a place is told when the page leads there** (`after`), and its enemies are of the level of the page. Whoever comes in at 14 begins on page 4, whoever comes at 16 at the Posts: nobody is sent two levels below himself.
- **The page comes first where whoever has it stands** (client ui/tracking.ts), in all countries. What the same person has beside it he says first.
- **Whoever is alone is looked for** (server world/vale/pieces.ts, `roams`): five and a half minutes on foot without anybody, and somebody of that country comes up, the one who lives nearest of those he has not met. For a minute he waits until nothing else is about. Never in a camp of the Host.

## Measured

TABLE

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
