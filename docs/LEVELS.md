# From one to fifty

The owner, 27 December: "The starter zone feels great, the leveling is linear and feels efficient. I want you working on the next zones in leveling order until it feels that good all the way to 50."

So one curve for everybody who works on a country. It is written down once, here, and kept.

**In three lines**
- A level takes 18 minutes at ten and 32 at forty-nine, a third of a minute more each time, never a jump. That is the scripted player (tests/bots/valeHour.ts); a person takes one and a half to two times as long.
- **Five quests and what one meets on the way are a level, at ten as at forty-nine.** An ordinary quest pays 12 in 100 of a level everywhere.
- A country is four to six levels of somebody's life: a thread of ten to thirteen pages with fifteen to twenty pieces of work along it. All the rest is there for whoever wants it, and nobody has to do it.

## The curve

Briarvale stays as it is (levels 1 to 10, 75 to 80 minutes). From there `minutes(level) = 18 + 0.35 × (level - 10)`.

| level | minutes for the next one | hours so far | a person, hours so far |
|---|---|---|---|
| 5 | 11 | 0:25 | 0:40 to 0:50 |
| 9 | 14 | 1:20 | 2 to 2½ |
| 10 | 18 | 1:35 | 2½ to 3 |
| 14 | 19 | 2:50 | 4½ to 6 |
| 20 | 22 | 4:55 | 7½ to 10 |
| 25 | 23 | 6:50 | 10 to 14 |
| 30 | 25 | 8:50 | 13 to 18 |
| 35 | 27 | 11 | 17 to 22 |
| 40 | 29 | 13:20 | 20 to 27 |
| 45 | 30 | 15:50 | 24 to 32 |
| 49 | 32 | 18 | 27 to 36 |

What counts as kept: every level of a country within a quarter of this, the mean of a country within a tenth, three classes, three seeds.

**Until today** it was 18 to 27 minutes at 10 to 12, 33 to 37 at 19, 40 to 54 from 24 on: somebody who had got used to a level every quarter of an hour waited three times as long from Dawnreach on. The cause was one number: a quest paid 14 in 100 of a level at 8, 9 at 12, 6 at 19 and 5.6 from 20 on.

## What pays how much

| | of what one gets in a level | a single one |
|---|---|---|
| quests | 65 to 70 in 100 | 12 in 100 of a level for an ordinary one (`taleXp`, realm/author.ts); a page or an errand 0.4 of that, a named foe 1.6, the end of a country 2.4 |
| what one kills | 20 to 25 | as before, no number of a fight has changed: 180 of one's own level would be a level (75 at eight) |
| places and finds seen for the first time | 5 to 10 | 0.22 and 0.24 of a quest, a find settled 0.3 more |
| what happens by itself | 5 | 0.3 of a quest for somebody who comes up and speaks, 0.7 to 0.9 for an event one works for |
| a dungeon, the first time, with its two quests | on top | about one level for 20 to 35 minutes; a second run half of that |

- The table of experience (`ladder.ts`) stays as it is, for old characters too.
- Everything that is paid by `taleXp` went up with it: finds, events, holds, the work of towns.
- Coin has not changed.

## Who is where, and when

Two countries lie side by side at nearly every age. **One of them is enough**; whoever wants to see both is a little ahead of the second and comes in at the page of his level.

| | bands of the country | the thread takes one from, to | minutes | road |
|---|---|---|---|---|
| Briarvale | 1 to 10 | 1 to 10 | 80 | both |
| **Hollowdown** | 8 to 14 | **10 to 15** (14 at the Old Bed, 15 at the abbey) | 95 to 110 | both |
| **Sallowfen** | 12 to 18 | **14 to 18** (from 12 on somebody finds work) | 80 | water |
| **Elderwood** | 14 to 20 | **14 to 19** | 100 | wood |
| Skerrow | 16 to 22 | 18 to 22 | 85 | water |
| Dawnreach | 18 to 24 | 19 to 24 | 110 | wood |
| Highmarch | 20 to 26 | 22 to 26 | 90 | water |
| Amberveldt | 24 to 30 | 24 to 29 | 120 | wood |
| Jadewater | 26 to 32 | 26 to 31 | 120 | water |
| Sunscar | 28 to 36 | 29 to 35 | 155 | wood |
| Frostmere | 30 to 37 | 31 to 36 | 130 | water |
| Gloamwood | 35 to 41 | 35 to 40 | 135 | wood |
| Pale Waste | 36 to 42 | 36 to 42 | 170 | water |
| Cinderlands | 40 to 46 | 40 to 45 | 145 | wood |
| Stormcrown | 42 to 47 | 42 to 47 | 150 | water |
| Wyrmspine | 45 to 50 | 45 to 50 | 155 | wood |
| Riven | 47 to 50 | 47 to 50 | 95 | both, at the end |

- **Water:** Hollowdown, Sallowfen, Skerrow, Highmarch, Jadewater, Frostmere, Pale Waste, Stormcrown, Riven. **Wood:** Hollowdown, Elderwood, Dawnreach, Amberveldt, Sunscar, Gloamwood, Cinderlands, Wyrmspine, Riven.
- **All sixteen, one after the other** (the quest "By Hand" goes that way): two to three levels in each. He comes in at the page of his level and goes on when somebody sends him, or when the thread ends.
- The last page of a country names both that come next, and why.

**So for a country of four to six levels, by the thread alone**

| minutes | pieces of work | pages |
|---|---|---|
| 75 to 85 (four levels) | 15 to 18 | 10 to 12 |
| 100 to 120 (five) | 20 to 23 | 11 to 13 |
| 130 to 170 (six) | 26 to 30 | 12 to 14 |

That is one piece of work every four and a half minutes, the way there and the way back in it. Today it is one in six in most countries, and a level is that much longer there until its thread stands: **do not mend that with more experience, but with shorter ways.** The next piece of work is where the last one was.

- Three places to a level, each with one or two pieces of work on the thread, the second of them somebody with a name every second or third place.
- A quest is for the level at which the thread brings one there. It is offered from one level below on (`minLevel`, level - 1, for all countries; zone-fen's shared step sets it), camps of the Host and other work for two at their own level.
- Of 60 to 88 quests in a country the thread uses a third. What is not on it is offered beside it, in the same place, at the same level: nobody is sent across the country for it.

## What one gets on the way

| | when | |
|---|---|---|
| new abilities, trainer | 11 or 12, 14 or 15, 17 to 20, 22 to 26 | between two of them each level brings higher ranks |
| new abilities, talents | 15, 25, 40 | one in every tree each time |
| talent | every level from 5 on | |
| a horse | 10 | 15 silver, 60 in 100 faster |
| a whole set | once in every country | the thread's work pays every place of the body once, two or three of them rare (whoever has a name). So something new to put on every five to eight minutes, and nobody buys what he is about to be given |
| dungeon | one or two in every country, at the end of the third quarter of the thread | it pays the best things of the country; the thread leads to its door, and goes on for whoever does not go in |

The level is that of the quests inside. Open today is the Abbey; the others wait for their doors.

| road | dungeons by level |
|---|---|
| both | the Drowned Abbey 10 to 14 (the thread brings one there at 13 or 14) |
| water | the Sunken Mill 16, Hagmother's Mound 17, the Wreckers' Deep 19, the Stormglass Light 21, the Griffon Shaft 25, the Ogre Halls 26, the Serpent Stair 31, the Temple of Rain 31, the Mammoth Vault 35, the Giants' Kettle 36, the Ice Crypts 38, the Winter Court 42, the Cloud Vault 46, the Anvil of Storms 47 |
| wood | Silkfall 18, the Hollow Heart 19, the Deserters' Keep 23, the Undercroft 23, the Red Kraal 29, the Buried Herd 30, the Forgotten Kings 34, the Glass Pit 33, the Wake House 38, the Unlit Abbey 40, the Ash Foundry 45, the Old Mother's Throat 46, the Red Hatchery 48, the Wyrmgrave 50 |

**Open, for the owner:** from 26 to 50 no trainer has a new ability for anybody, only talents have (one at 40); and there is no faster horse. A second one at 30 would shorten every way in the second half.

## How it is measured

`npx tsx tests/bots/valeHour.ts <class> <minutes> --land=<country> --level=<level> --seed=<n>`, better with what he has at the end of the country before (`--save`, `--as`), three classes, three seeds, on GitHub's machines; `tests/bots/leveling.ts` for fighting and nothing else (46 to 51 hours to fifty). One run says little: the nearest work decides the way, and one camp of the Host can cost ten minutes.
