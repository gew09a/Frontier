# Finds: what lies between the places

A find is something on the continent that nobody sends you to: a wagon of the Host with a broken axle, a page of
somebody's diary, a man who sells lies, a gully with a box at its end. Each one is found once by each player (experience,
a mark on the map, a line in the book of finds), and most of them can be settled once. Code: `packages/shared/src/finds/`,
`packages/server/src/world/finds/`, `packages/client/src/render/env/continent/finds/`, `packages/client/src/ui/windows/finds/`.

## Three things make a find

| What | Where | Says |
|---|---|---|
| **kind** | `finds/kinds.ts` | how it behaves: sign, ground it wants, how many, what F is called, how long it takes |
| **text** | `finds/lore/<region>.ts`, else `finds/lore/common.ts` | what one reads, what one can choose, what comes of it |
| **spot** | `finds/spots.ts`, written by `scripts/finds/lay.ts` | where, which way it looks, its level |

`defs.ts` puts them together: `FINDS['find:hollowdown:wagon_2']`. A country without a file in `lore/index.ts` has no finds.
The nth find of a kind takes text n of its country, and begins again when they run out: two texts for four wagons are fine,
one text for four hermits is not.

## Ids stay

People's saved games and quests name them. `lay.ts` keeps every row that still fits, with its number, and only fills the
gaps. Run it after places, quest areas or holds have moved: `npx tsx scripts/finds/lay.ts [region ...]`; a second run must
change nothing. A find that a quest names keeps its number whatever happens: if it cannot stay, it moves to the nearest
ground that suits it (unnamed neighbours make way for it, except in countries people know), and the script says so. Then
`npx tsx scripts/realm/bearings.ts` tells whether "northeast, by the road" is still true. A number that has gone is never
given to another find (`NUMBERED` in `spots.ts`). When places have come to a country that had none, `--prune` takes away
what has become superfluous, except in the countries people know already (`KNOWN`, by now all of them). In those nothing goes at
all: what has to make room moves to the nearest ground that suits it and keeps its number, a raft to the nearest still water. `--fresh` throws everything away, never
after a release. `--why` says why ground stays empty.

New texts for a kind go to the end of its list, and only where there are at least as many finds as texts: text n belongs to
find n, and counting starts again after the last one, so a longer list changes what the later finds say.

One kind is not laid by luck: `heart`, what there is to do in the middle of a quest area and nowhere else. The place says where
(`spot` of its heart in `realm/hearts.ts`), the country's text says which place (`place`) and what one puts one's hand on (`thing`).
`lay.ts` brings the two together, so run it after baking. The number is the text's place in the list: new ones go to the end.

What it keeps away from: hubs, quest areas and holds (60 m), things, enemies and sites (`OFF_AREA`, `SITE_ROOM`), other
finds (78 m). A fishing hole goes to the nearest bank, looking at the water. What it wants: 91 % of the dry ground within
100 m of something. Measure, on a grid of its own: `npx tsx scripts/finds/cover.ts`.

## Sending people to one

In a tale: `goals: [find('grave_2', 'Read the grave by the ford')]` (`realm/author.ts`). Ids: `npx tsx scripts/finds/list.ts
<region> [kind ...]`, or `--near x z`. It counts when the find is settled; whoever had settled it before only has to go
there. The validator knows the ids. Send people to graves, hermits, views, stones and beasts, and not to herbs.

## What can come of one

`FindEffect` in `types.ts`, helpers in `write.ts`. Coins are shares of what a quest pays at that level (`coins(0.5)`).

| Helper | Does |
|---|---|
| `coins(share)`, `goods(id, n)`, `gear(rarity, slot?)` | into the bag; gear fits the class |
| `aura(id)`, `heal`, `hurt(share)` | a boon that lasts, full health, a share of it gone (never kills) |
| `foes([who], [then], after)` | they come at once; `@man`, `@beast`, `@dead`, `@host` are somebody of that country |
| `reveal(n, within)` | the nearest finds one has not heard of, on the map |
| `lift`, `across` | to the nearest roof; to the other end of a basket's line |
| `luck([weight, says, ...effects], ...)`, `throwDice` | one of these; two dice against two |

A choice (`may(text, says, gives, more)`) can cost something, come back after minutes (`again`), or leave the matter open
(`open`). With people (`each: true` in the kind) every choice stands for itself.

## Adding a kind

1. `types.ts`: its id. `kinds.ts`: its line. `sign` is what gives it away from 60 to 100 m; `want` is tried in that order,
   the first being the most important; `least` 0 where some countries have no such ground.
2. `pieces.ts`, `BUILD`: what stands there (metres right and forward; front is +z). Anything new gets a footprint in
   `footprints.ts` and a model in `client/.../finds/models/`. `STAND` if one talks to somebody beside the middle.
3. `lore/common.ts`: at least one text, or the kind is not laid. Better ones in the countries.
4. `client/src/ui/logic/finds.ts`: which of the icons it has on the map.
5. `npx tsx scripts/finds/lay.ts`, then `npx vitest run packages/server/test/finds.test.ts`: a test player goes to every
   find there is and settles it with the messages of a client. It takes some minutes; `-t "of hollowdown"` for one country.
6. Look at it in the sandbox: `__GAME_DEBUG__.dev({ k: 'find', id: 'find:hollowdown:wagon_1' })` in the browser's console
   puts you in front of it; `{ k: 'finds', do: 'reveal' }` marks all of a country on the map, `'forget'` begins again.

## Texts

Short, spoken, concrete, dry. Somebody was here, and one can tell who. Never lore, never prophecy, no long dashes, no
three dots, straight quotes. Lengths are in the test (name 34, text 520, what one reads after it 420). A text in
`common.ts` names no place and no weather: it is read from the swamp to the glacier. The Host has a white handprint on
ash grey, quartermasters and too much paper; the people in it are mostly tired.

A grave can belong to somebody: `kin: { who: 'highmarch:dag', word: '...' }`. Whoever has read it can bring word to that
person, who has something to say that nobody else gets to hear. That is the best thing in here. Be careful with it.

Pages and carved stones are sets (`sets` in the country's file). As many are laid as there are parts; whoever has all of
them gets `whole` and `gives`.

## Saved

`characters.finds` (migration 015), one number for each find: 0 told of, 1 found, 2 settled, 3 word brought; a large number
is the time in ms from which it can be settled again. `find:...#1` is the second choice at a find where each stands for
itself. Unknown ids are kept: a country that is taken out for a day costs nobody anything.

## On a slope

Carts, stones and coats lie the way the hill lies (`seatOf` in `pieces.ts`), houses are set into it. What would hang in
the air for more than a hand (`LOOSE`) is left out if it is an extra, and if it is what the find is about, the layout
takes other ground. Where the land has a hole that one can fall into and not climb out of, it hangs up two baskets on one
line (`rope`): that is the way out, and the reason to go in.

## Signs

Each kind has one (`sign` in `kinds.ts`), drawn by `client/.../finds/signs.ts`: smoke, steam and birds by day, light and
glints at night, a tall rag (`f_pennant`) or a banner among its pieces where the sign is `pennant`. They are made for 60 to
100 m: what shines has a smallest size in the picture, and covers by day what it could not outshine. Look at a new one from
75 m before you call it done, in daylight, on snow and in a wood. Tracks are the exception: one has to come across them.
