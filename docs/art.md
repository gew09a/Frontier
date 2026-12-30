# Models made by hand

Somebody makes models, clips and pictures for us; this page says how they get into the game and what they may cost. Who is played by which model: [art-cast.md](art-cast.md). What a delivery has to look like stands in its own repository (SPEC.md there), not here.

**They are not ours to publish.** No model, picture or clip, and no name of whoever made one, goes into this repository, its history, or a machine of somebody else. The packed files lie in `packages/client/public/assets/art/`, which git ignores; `/tmp`, a disk or a private store are fine. Without that folder the game asks for nothing and everybody looks as he always did: tests hold that (`art-none.test.ts`).

## A delivery gets in

1. Fetch it beside this repository, into `../frontier-art` (`git lfs pull` if files open as three lines of text).
2. `npm run art` (or `npm run art -- <folder>`; needs Python with Pillow). Five minutes the first time, seconds afterwards: pictures are kept by what they were made of.
3. Read what it says. `refused` was left out and why; `note` is for whoever made it: a foot that slides, a bone nobody knows.
4. Start `npm run dev` anew: which list there is, is looked up when the page is built. Exactly one `index-*.json` may lie in the folder; when it is copied, replace the folder.

`npm run build` and `npm run pack:friend` take the folder along. Whatever is built from git does not have it.

The packer (`scripts/art/`) turns every bone straight at rest, makes simpler bodies where a delivery has none, thins out keys nobody would miss, measures how fast the feet of a gait really go, and puts it all in small bundles whose name is their content.

## A role

Data, in `render/models/cast/`, described in `role.ts`. A creature is one piece: `{ worn: ['grey_wolf'], height: 1.35 }`. People are put together (`people.ts`): a body, a set of clothes for every place, a colour for each, things in their hands. No code knows a combination, so a new outfit is one line. Words for what somebody wears (`dress.ts`, `wornOf`):

| Word | |
|---|---|
| `worn_sword` | a piece of the delivery |
| `worn_sword@back_weapon` | the same, on the back |
| `blood_levy@bare` | without what he usually holds |
| `human_m_upper_arms@shown` | skin that is drawn although a shirt hides it |
| `town_guard_chest~2` | dyed by itself, in the second of his coats |
| `=mainhand/axe_plain/iron` | one of our own weapons, lent (`oldArms.ts`), until there is a model |

What is in the hands decides how one stands, strikes and casts (`hands.ts`). For whatever there is no clip people of ours do it first, and he copies them (`borrowed.ts`): riding, swimming, sitting, work.

Look at it: `preview.html?mode=art&list=m.folk_captain~idle~0~25;e.front:spear~attack~0.2~40`, all words in `preview/art-mode.ts`; every creature at once with `&sheet=run`; `&models=old` and `&players=old` for before.

## What it may cost

| | Normal | Low | Potato |
|---|---|---|---|
| Pictures of all bodies together | 64 MB | 16 MB | 4 MB |
| Points of a page | 1024 | 512 | 256 |
| Where the card cannot read them packed | 59 MB | 22 MB | 15 MB |

That is fixed (`store.ts`, `PLANS`): 48 pages, a creature takes one and a third, a man in one outfit about three, and whoever wears the same shares them. When it is full, whoever has not been seen for longest goes; if all are in sight, the newcomer keeps his old body and is asked for again.

Nothing is loaded before somebody needs it. Whoever comes into sight is asked for, nearest first, two at a time; the kinds of a country come behind them, before one meets them. The old body stands there until then, and the new one is woven in over it, never in the middle of a blow (`game/Actors.ts`). Behind the loading screen eight at a time, and it waits for them up to four seconds.

Measured on a machine with two cores and no graphics card, files on its own disk:

| | |
|---|---|
| A creature, from asking to being there | 0.13 to 0.29 s |
| Sixteen different people of a camp | 3.0 s, behind the loading screen 2.4 s |
| Longest the page stood still for it | 33 ms |
| Working out a pose | 9 µs a wolf, about 23 µs a player |
| 30 players, each in other things | 104 draws and 1.0 million triangles; ours 104 and 0.7 |
| 150 wolves | 26 draws, 0.5 million triangles; ours 0.9 |
| To download | 43 MB all of it; a wolf 0.3, the first person 1.8 |

Of a kind with no more than eight in the picture all are as detailed as the nearest (`ranks.ts`, `FEW`): fewer draws for a few triangles. From nine on there are three bands.
