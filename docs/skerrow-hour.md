# The Skerrow Coast, 16 to 22: twelve tides till Thursday

## Five minutes, for whoever wants to look himself
1. `/page 1 skerrow` in the chat puts you on the road before Gannet Haven, level 17, beside Barnaby Quince. F: he shows you a mourning card for a ship that has not sunk yet. Over it stands "Till Thursday, tide 1 of 12".
2. That is the way through the country, and it is a clock. The Charlotte lies at anchor in the fjord with all her lamps lit and waits for a pilot. On Thursday she is to be wrecked. Everybody can see her, everybody has something to do with it.
3. `/page <1 to 12> skerrow` goes to any of them, with everything before it done and you of the right level. Your quests of Skerrow are set back for it, nothing else.
4. The best four: `/page 3` (the lady on the stool, who has come early to sign for the wreck), `/page 6` (who lights the stove at Cold Skerry), `/page 10` (what time it was), `/page 11` (Thursday: light the old lamp, and stand in the door).
5. `/page 8` leads to the sands below the Stormglass Light: a dungeon for one, 20 to 22. Merrin sends you in.
6. Whoever comes from the Sallowfen at 18 begins at the first tide, and so does whoever comes at 16; whoever comes out of the Elderwood at 20 goes from the first straight to the fifth, at the chapel.
7. `/event cards`, `weep`, `blanket`, `coffin`, `plague`, `legs`, `breeze`, `lamps`, `picnic`, `one_boot`, `bearers`, `odds`, `fogbell`, `friday_cake`, `nine_yards`, `pilot`, `flags`, `drum`, `toy`: nineteen people who come up to you on the way. Stand still, or walk on.
8. `/event fresh`, `postbag`, `nobody`: three things that want a pair of hands. A roof that would like to go, the post from the ship, and sixty dead men who follow whoever has the lamp.
9. At the last one Isa writes down that one has come in, and you get your stone: whoever sleeps in Gannet Haven has one on the rope over the roof. Each class has its own, and nobody else has it.
10. Bersi Varrick, off the Charlotte, tells everybody that you held the door against two hundred. He sends you to Stanmoor, in the Highmarch, and Bet Halyard at the gate of the Haven has a coach that goes there from now on.

## The way, tide by tide

`page` on a tale makes it a tide (regions/skerrow/tales/charlotte.ts). In brackets what can be done beside it.

| tide | from, to | level | work on the way |
|---|---|---|---|
| 1 | Barnaby Quince, by the road, to Corwen Daw, Gannet Haven | 17 | Lost With All Hands (the Constant Heart, on the Wrack Line) |
| 2 | Una Cleat to Isa Rowan, the Hard | 17 | One for Each; then His Share, on the Wrack Line, and One for the Bird, on the Egg Ledges, past the stone at Wrackstead |
| 3 | Isa to Prudence Lyle, over the bridges | 18 | Subject to Weather, A Column for Soup, both on Wreckers' Beach in one go |
| 4 | Lyle to Father Crake | 18 | Never a Minute Late (Mr Lusk) |
| 5 | Crake to Ferris Loy, the Cape | 19 | Lift One End (Answers to William, in the same rows) |
| 6 | Loy to Owen Tarry, Cold Skerry | 19 | She'll Be Cold |
| 7 | Owen to Merrin Vane, Wrackstead, by the stone | 20 | Sixty Pairs of Hands, at Tarpot Proof of Life, on the Stair (Good at Being Dead, Taken So Young) |
| 8 | Merrin, the Glass Sands and back | 20 | That's Only a Tuesday; He Doesn't Like Swede: the way into the Stormglass Light |
| 9 | Merrin to Isa | 21 | (the Wedding Gale) |
| 10 | Isa, Corwen Daw, Isa | 21 | |
| 11 | Isa to Ferris Loy: Thursday | 22 | the old light |
| 12 | Loy to Isa | 22 | home |

- **What is beside the way waits** until one has passed: the harpies, the letters, the kale, the Dimming, the Bone Yard, the boards. The small things of the Haven are for 16, for whoever comes that early; at 18 nobody is asked to do them.
- **The sixty go home** (Mind the Pudding) after the thread, for whoever wants to see it: with Uncle Hawser, the mast and the pudding done.

## Measured

The scripted player (tests/bots/valeHour.ts, `--land=skerrow --until=22`), three classes, three seeds, 27 December, on the land that is online today. Seven of the nine come out of the Sallowfen at 16, one at 18, one at 19; nine more begin at 20.

| | warrior | mage | ranger | wanted |
|---|---|---|---|---|
| begins at | 18 · 16 · 16 | 16 · 16 · 19 | 16 · 16 · 16 | |
| minutes to 22 | 90 · 115 · 115 | 133 · 109 · 64 | 119 · 105 · 128 | from 18: 85, from 16: 125 |
| level 18, 19, 20, 21 in minutes, all nine | 22.4, 18.6, 24.4, 24.3 | | | 21, 21, 22, 22 |
| deaths, one in so many minutes | 90 · 38 · 57 | 13 · 22 · 16 | 59 · 52 · 21 | 12 |
| things nobody ordered | 13 · 18 · 17 | 15 · 17 · 10 | 15 · 16 · 17 | one in ten minutes |
| longest without one, minutes | 21 · 12 · 20 | 31 · 10 · 10 | 27 · 17 · 13 | 10 |
| offers two levels below or above him | 0 · 0 · 0 | 0 · 0 · 1 | 0 · 0 · 0 | 0 |
| fullest log, of 20 | 16 · 14 · 8 | 10 · 12 · 9 | 11 · 13 · 13 | never full |
| reading, % | 11 · 12 · 11 | 10 · 15 · 13 | 11 · 14 · 11 | under 12 |

From 20 on, all nine are 22 after 54 to 60 minutes (44 wanted), with 0 to 2 deaths and 7 to 8 % reading.

**What does not pass:** reading is 13 to 15 % in three of nine evenings. Whoever comes at 20 needs 35 minutes for that level instead of 22, because the first pages are for 17 to 19 (since then the lamps on the Dimming are his to light from the first tide on; not measured). And the walks to Father Crake and to Cold Skerry take two to four minutes with nothing near, and in seven of nine evenings he is more than ten minutes without anybody once. That is the land: on the one that comes next, the same walkers needed 55 to 93 seconds at the longest and met somebody after 16 minutes at the latest.

## Who comes up on the way

| `/event` | where | who |
|---|---|---|
| `cards` | on the road in | a woman with samples: willow or anchor, for Thursday |
| `weep` | from the Hard to the bridges | a hired mourner, who is new |
| `blanket` | from the bridges up to the chapel | a pirate who used to do the soup |
| `coffin` | below the chapel | a woman with a coffin that says "assorted" |
| `plague` | on the way over the Ling | nobody, with a paintbrush |
| `legs` | below Cold Skerry | a boat with four legs |
| `breeze` | from Wrackstead to the sands | a girl with an empty bottle |
| `lamps` | from Wrackstead home | a lieutenant of the Host, with a telescope |
| `picnic` | on the way up to the Cape, on Thursday | somebody's aunt, with a chair |
| `one_boot`, `bearers` | down again, afterwards | a woman with one boot on; four bearers who are not wanted |
| `odds`, `fogbell`, `friday_cake` | anywhere, while the ship lies there | a man who takes bets on the hour; a woman with a bell under her coat; the ship's second mate, who needs a cake for Friday |
| `flags` | from the beach on | a girl with two tea towels, who can only say "Good morning" |
| `toy` | after Cold Skerry | nobody, with a boat for a girl who was three |
| `pilot`, `drum` | from Wrackstead home, in the last days | the pilot, with a cold that is paid up till Friday; the band, all one of him |
| `nine_yards` | anywhere, afterwards | a widow with nine yards of ribbon to spare |

Whoever has met nobody for some minutes is looked for by the next of them whose words fit.

And three with something to do: `fresh` (above the Hard, a roof), `postbag` (the Wrack Line, letters in bottles, until the ship has come in), `nobody` (before the Cape, on Thursday).
