# Wreckers' Deep (`wreckers_deep`, skerrow, 18 to 20)

Built from the design in `realm/regions/skerrow/NOTES.md`. In the game: `/ready 19`, `/dungeon wreckers_deep`. Meant for one to five (`party`).

## What it is

A harbour inside the cliff. One goes in by the Crack, past a gallery of blankets, over two decks, down through a hatch into a hold, round a capstan, into a dock, and out again over the tide to three ships that are lashed together. Twenty-four rooms, thirteen packs, five bosses (one optional), four checkpoints, chests, three suits and 22 named things. Somebody is always hammering below.

1. **The Figurehead.** The deck creaks, and loose guns roll across it; two lanes are free. From half on it creaks twice. She sings, and that is there to be broken.
2. **The Press Gang.** One hooks, one gags, one ties. Whoever is hooked is dragged to the capstan (`carries`): break his grip, or hit him until he lets go. At two thirds and at one third the one who fights goes to the bars and another comes out; while that one stands, the first can hardly be hurt. A net of barrels comes down on several at once.
3. **The Bower.** Her shell is a hull. Lure her into a dock gate and it breaks. The chain sweeps the floor. Twice the tide comes up to half and only bubbles show where she will be.
4. **The Purser** (optional). His purses burst. There is a fine, and one keeps away from the box. At half he closes and his clerks take over.
5. **Captain Thrice.** She goes down three times: with a sabre, with the ship's wheel on her back, and wet through, when the sea comes over the deck and only the hatches are dry. The second time the middle of the deck turns as fast as the wheel (`turns`), so whoever stands still between two spokes is carried along between them, as NOTES.md asks. Each time she goes down, the ones below throw up cork jackets that swallow a tenth of one's health.

An optional pin on a chain lets a room of the crews' own things open; whoever knocks it out has forty mallets behind them for the rest (6% more damage).

## Measured

On `source` d0d9b227. Raw output is in `docs/guests/wreckers_deep/`. Uncommon clothes, level 19, `PERSON`, first tries, 60 a cell. How many of 100 fall:

| | warrior | mage | ranger | three | five | seconds: alone, three, five |
|---|---|---|---|---|---|---|
| The Figurehead | 48 | 43 | 68 | 47 | 57 | 42/44/42, 94, 87 |
| The Press Gang | 43 | 62 | 55 | 48 | 55 | 59/71/60, 124, 118 |
| The Bower | 43 | 40 | 68 | 52 | 50 | 70/74/79, 142, 143 |
| The Purser | 52 | 58 | 60 | 47 | 47 | 48/52/44, 108, 115 |
| Captain Thrice | 67 | 48 | 52 | 53 | 63 | 70/70/62, 127, 134 |

On average 50, 50, 60, 49 and 54. With 60 tries a cell may be 6 off by chance alone. Four 49, pairs 42 to 48 (30 tries).

Parties in which somebody is missing, with the new `bare` of `scaling.ts`, 60 tries:

| | three who strike | five who strike | three, nobody mends (guard, mage, ranger) | three, nobody mends (guard, warrior, ranger) | three, nobody holds |
|---|---|---|---|---|---|
| The Figurehead | 67 | 43 | 70 | 70 | 63 |
| The Press Gang | 88 | 57 | 88 | 80 | 55 |
| The Bower | 80 | 67 | 73 | 92 | 60 |
| The Purser | 85 | 48 | 87 | 80 | 67 |
| Captain Thrice | 58 | 25 | 47 | 75 | 80 |
| together | **75** | **48** | 73 | 79 | 65 |

Before `bare` it was 98 for three who strike and 100 for five. Three are now where you want them. **Five who strike have it easier than the 70 to 85**, and no harder than five with a guard and a mender (54). I have not bent the dungeon for that. In this one the `bare` numbers for five are too kind.

`FLAWLESS`, everybody: 0 to 7 of 100 (30 tries), on average under 1. Packs, 60 tries, warrior, mage, ranger, three and five: 7, 8, 11, 8 and 9 on average; without mistakes nobody falls to them (one cell of 65 has 13).

Whole runs, `ordinary`: all nine alone reached the end, in 16 to 50 minutes (on e6eb30ef, before the last change of pace). On the same state four of four with three did in 39 to 59. None of three with five did within 60 minutes; an earlier one took 65.

## What is not right yet

- Outside of 50 to 60 by more than chance: the Figurehead and the Bower for a ranger (68), the Bower for a mage (40), Captain Thrice for a warrior (67).
- Five who only strike, see above; Captain Thrice is the worst of it (25).
- **It is long and bloody for groups of `ordinary` bots**: 57 to 190 deaths on the way. Once their potions are gone they win a boss only now and then, and one five stood before the Figurehead 36 times.
- Packs above 20: `keel_end` for a mage or a ranger (20, 23), `caulkers` for a ranger (27). Two alone barely fall to packs at all (1, warrior with mage).
- The whole runs above are from before seven packs were made lighter.
- Nobody has played it by hand. I have seen every room in the preview, not in the running game, and have not heard the sounds.

## I need from the engine

1. **A front of its own** in `dungeons/fronts.ts` and `env/kit/fronts/`: a crack in a cliff, with a lamp and a draught. Now it is the plain doorway of cut stones, and that stands in a meadow.
2. **Left out of the design**, because no act does it: picking up coins and paying at the box, a captain who must fall on dry boards or comes back, crews who fight beside one.

The quests are here as well, in `realm/regions/skerrow/tales/thursday.ts`: one that leads to the door, and one for its captain.

I took no body that was not there. No picture, model or sound files.
