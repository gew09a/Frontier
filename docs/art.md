# Models made by hand

Somebody makes models, clips and pictures for us; this page says how they get into the game and what they may cost. Who is played by which model: [art-cast.md](art-cast.md). What a delivery has to look like stands in its own repository (SPEC.md there), not here.

**They are not ours to publish.** No model, picture or clip, and no name of whoever made one, goes into this repository, its history, or a machine of somebody else. The packed files lie in `packages/client/public/assets/art/`, which git ignores; `/tmp`, a disk or a private store are fine. Without that folder the game asks for nothing and everybody looks as he always did: tests hold that (`art-none.test.ts`).

## A delivery gets in

1. Fetch it beside this repository, into `../frontier-art` (`git lfs pull` if files open as three lines of text).
2. `npm run art` (or `npm run art -- <folder>`; needs Python with Pillow). Five minutes the first time, less than one afterwards: pictures are kept by what they were made of. Bodies nobody in the game has are left out with all their clothes (`NOBODY` in `pack.ts`, 4.5 MB each); `--without none` takes everything along, `--without orc_f,orc_m,goblin_m,goblin_f,land` leaves out trees and rocks as well.
3. Read what it says. `refused` was left out and why; `note` is for whoever made it: a foot that slides, a bone nobody knows.
4. Start `npm run dev` anew: which list there is, is looked up when the page is built. Exactly one `index-*.json` may lie in the folder; when it is copied, replace the folder.

`npm run build` and `npm run pack:friend` take the folder along. Whatever is built from git does not have it. For the server online `scripts/online-branch.sh <commit> <packed folder> <private repository>` makes a branch that has both, in a private repository and nowhere else.

The packer (`scripts/art/`) turns every bone straight at rest, makes simpler bodies where a delivery has none, thins out keys nobody would miss, measures how fast the feet of a gait really go, and puts it all in small bundles whose name is their content.

## Icons

A delivery may also hold icons: `icons/abilities/<id>.png` (full square) and `icons/menu/<id>.png` (transparent), 256 x 256, the name is our id. They need no entry in the manifest; `npm run art` makes `icon.ab.<id>-….webp` and `icon.mn.<id>-….webp` of them, and the page takes such a picture in the place of our own drawing, also on what the ability leaves on people and on the talent that teaches it. What we have asked for: `feedback/icons-from-the-game.md` in their repository.

Until then ours are drawn by code (`client/src/ui/icons`). In The Crossing `weathered.ts` makes every one of them darker and rougher: dull materials, light from one side, dirt, a thin edge instead of thick ink. `anew.ts` and `anewMenu.ts` are drawn for it from the start. Each is worked out once and then kept as a picture (`bake.ts`). `?icons=old` shows them as they were; the first world always does.

## A role

Data, in `render/models/cast/`, described in `role.ts`. A creature is one piece: `{ worn: ['grey_wolf'], height: 1.35 }`. People are put together (`person.ts`): a body, a set of clothes for every place, a colour for each, things in their hands. No code knows a combination, so a new outfit is one line:

- `town.ts`: the ways a trade dresses. Which of them somebody wears, his dyes, face, hair, skin and height come from his name (`names.ts` says whether it is a man's or a woman's), so he is the same tomorrow. Each way is a body to be sewn, colours cost nothing: rather three ways and many dyes than ten ways.
- `wardrobe.ts`: which set, cloak or weapon stands for each family of items (shared `items/looks.ts`). What is special looks like the family it grew out of until it has a line of its own.
- `slaves.ts`: elves and dwarves in irons, six of each kind: men and women with three faces.
- `people.ts`: the Host, robbers and whoever else is built like a person.

The delivery says what goes with what, and nobody has to think of it: hair lies flat under a hat and falls over a cloak (`forms`), a cloak takes off the shoulder pieces that do not fit under it (`without`), things in the hand are as large as the body asks for (`items`).

 Words for what somebody wears (`dress.ts`, `wornOf`):

| Word | |
|---|---|
| `worn_sword` | a piece of the delivery |
| `worn_sword@back_weapon` | the same, on the back |
| `blood_levy@bare` | without what he usually holds |
| `human_m_upper_arms@shown` | skin that is drawn although a shirt hides it, dyed like the sleeve |
| `quiver_iron_back@over` | hung over a cloak |
| `bag_pouch_waist` | a bag, beside the belt and not instead of it |
| `town_guard_chest~2` | dyed by itself, in the second of his coats |
| `=mainhand/axe_plain/iron` | one of our own weapons, lent (`oldArms.ts`), until there is a model |

What is in the hands decides how one stands, strikes and casts (`hands.ts`). For whatever there is no clip people of ours do it first, and he copies them (`borrowed.ts`): riding, swimming, sitting, work.

Look at it: `preview.html?mode=art&list=m.folk_captain~idle~0~25;e.front:spear~attack~0.2~40;n.folk_smith!Berrit Holt~idle~0~25`, all words in `preview/art-mode.ts`; every creature at once with `&sheet=run`; `&models=old` and `&players=old` for before.

## What it may cost

| | Normal | Low | Potato |
|---|---|---|---|
| Pictures of all bodies together | 64 MB | 16 MB | 4 MB |
| Points of a page | 1024 | 512 | 256 |
| Where the card cannot read them packed | 59 MB | 22 MB | 15 MB |

That is fixed (`store.ts`, `PLANS`): 48 pages, a creature takes one and a third, a man in one outfit about four, and whoever wears the same shares them. Faces, swords, cloaks, hats and hair are packed at half the width, bags at a quarter (`MOST` in `pack.ts`). When it is full, whoever has not been seen for longest goes. The last quarter is kept for what is small: whoever comes when everybody else is in sight has a coat half or a quarter as fine, so nobody waits for good. Some 130 different skins of a whole page fit in that way; only beyond that does a newcomer keep his old body and is asked for again.

Nothing is loaded before somebody needs it. Whoever comes into sight is asked for, nearest first, three at a time, and more where pictures are slow (`pace.ts`: what it may take of a picture is counted by the clock); the kinds of a country come behind them, before one meets them. Until then nobody is there (`wait`, characters/index.ts): one of our own bodies takes 30 to 130 ms of the page, a new one 1 to 6, in small pieces. Only if it takes longer than two seconds, one for somebody who may strike, and four times that while others keep coming, he gets one of ours; the new one is then woven in over it, never in the middle of a blow (`game/Actors.ts`). Behind the loading screen eight at a time, and it waits for them up to four seconds.

A window with a figure in it (character, trying on a reward) draws on a card of its own, and what is on the card of the world is not on that one. So the points of my own skins are kept (`dear`, `book.ts`, about 6 MB for one outfit), and whoever stands in a window is asked before everybody else. Until all of him is there one of our own bodies stands in for him, at once; in new things he keeps the old ones on for up to three seconds (`characters/outfits/figure.ts`). The start screen and the prisoners of a dungeon change over the same way.

Measured on a machine with two cores and no graphics card, files on its own disk:

| | |
|---|---|
| A creature, from asking to being there | 0.13 to 0.29 s |
| 47 people of a camp, 45 different bodies | 3.8 s, behind the loading screen 4.7 s |
| The same camp in the game | 58 bodies worn at once, 55 MB of corners, 41 of 48 pages |
| Longest the page stood still for it | 33 ms |
| Working out a pose | 9 µs a wolf, about 23 µs a player |
| 30 players, each in other things | 104 draws, 1.3 million triangles, 34 MB of corners, 29 pages; ours 104 and 0.7 |
| 150 wolves | 26 draws, 0.5 million triangles; ours 0.9 |
| To download | 91 MB all of it, 8 of that trees and rocks ([art-land.md](art-land.md)); a wolf 0.3, the first person 1.8, the 22 people one meets first in the camp 7.9 together |

Of a kind with no more than eight in the picture all are as detailed as the nearest (`ranks.ts`, `FEW`): fewer draws for a few triangles. From nine on there are three bands.

Somebody still has his old body? `&diary` in the address, then `__GAME_DEBUG__.diary()`: when each body was asked for, fetched, given a place, painted, put together and put on, in milliseconds and in pictures drawn, and how often there was no place (`full`).
