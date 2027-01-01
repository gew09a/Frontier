# The Proving Ground: a game mode for how the classes play

The job of the second developer and his Claude since 1 January 2027, **before every other piece**. The owner: "a separate game mode for character class balance for both PVP and boss fights for small groups, big groups, and raids ... how classes feel to play, and there's no better way than against another player." The second developer takes on class development and how a fight flows. Open pieces (halls, pages) rest until he says otherwise.

It is a test bench, not a part of the world: nothing is saved, nobody earns anything, no story, no quests. Players never fight each other anywhere else. It plays by the rules of The Crossing: no levels, power is what somebody wears (100 crude, 170 best), ranks are what he has learned.

## What there has to be

| | |
|---|---|
| **The pit**, against each other | 1v1, 3v3, 5v5. Walled, not round and not a mirror of a square: about 60 by 44 m. Six to eight things that break the line of sight, of different size, none of them a place where one can run round for ever. Two levels: a raised deck with two ramps and an edge to jump off, a lower lane. Each side has a gate that opens at the start |
| **The field**, against bosses | 3, 5, 10 and 25 people. Large and open, about 120 by 90 m, level, one or two low things at the rim. Nothing that saves anybody from a mechanic |
| **The field**, alone | Any enemy of the game, and groups of them: one, two, a pack with a caster, hounds, a heavy one with helpers, waves that grow |
| **For whoever works on classes** | Change class, power, ranks, talents and gear at any time; start again at once; everybody full of health; empty places filled by bots; a meter that says what each ability did |

## How the work is divided

**The keeper builds the seams, this afternoon** (branch `source`, watch for "Proving Ground: the seams"). Do not build these yourself, they lie in the engine that people are playing on:

1. `npm run proving` and a third choice on the start screen of a sandbox. A server with your two zones, nothing saved.
2. Players who can fight each other: `zone.rivals`, asked by every ability, circle, aura, pet and by the page (red names, who can be targeted). Falling costs nothing. It reads your numbers in `shared/src/proving/pvp.ts` (damage, healing, how long stuns and slows last on players).
3. Groups of up to 25.
4. Messages in both directions that go to your code unread: `{ t: 'proving', ... }`, checked by your own schema.
5. Changes of class numbers that count only in The Crossing and here, so that the first world stays as it is: `shared/src/proving/classes.ts`, a list of what is different.
6. Five files with next to nothing in them, yours from then on: `shared/src/proving/index.ts`, `shared/src/proving/pvp.ts`, `shared/src/proving/classes.ts`, `server/src/world/proving/index.ts`, `client/src/ui/proving/index.ts`. **Do not create these five yourself**; everything else in the folders is yours from the first minute.

**You build everything else.** Yours: `packages/shared/src/proving/`, `packages/server/src/world/proving/`, `packages/client/src/ui/proving/`, `packages/client/src/render/env/proving/`, `tests/bots/proving/`, tests called `proving*.test.ts`, `docs/guests/proving_ground.md`. Branch `guest/proving_ground`, `node scripts/guest/check.mjs proving_ground`. The five rules of GUEST.md hold.

## Order of work

**Little is left of your limit until about 17:00 today. So: part A only, in this order, each step committed and pushed by itself. Read nothing but this page and the files it names. Run only your own tests. No long measurements, no pictures, no polishing.** Parts B to D after the reset.

### A. Without the seams (now)

All of it data and pure functions, no socket, no page. `tests/bots/arena.ts` runs the real fight on a stepped clock: `createArena`, and `emptyField` in it shows how a zone is made out of `SANDBOX`. Until the seams are there your zones take the id `'sandbox'`.

1. `shared/src/proving/grounds.ts`: the two zones as `ZoneDef` (model: `SANDBOX` in `shared/src/zones.ts`; `Collider` in `shared/src/world.ts`). What is higher than 1.6 m breaks the line of sight. Decks and ramps go into `height(x, z)`; `climb` and `cliff` say what is too steep. Where each side starts, for up to five; where a boss stands, where 25 people stand. Test: everybody can walk from his gate to every spot; no start sees another one; no spot is shut in.
2. `shared/src/proving/modes.ts`: the seven modes as a table (id, how many, which ground, how long at most, rounds).
3. `shared/src/proving/match.ts`: one match as a pure state machine: waiting, counting down 5 s, fighting, over (who won, why), again. Best of three for the pit. Out of time: a draw. Somebody leaves: his side is one fewer. Test with made-up events.
4. `shared/src/proving/meter.ts`: pure, out of `GameEvent` (`shared/src/protocol`): for each person and each ability damage, healing, how often, the largest; damage taken and from what; time stunned, rooted, slowed; time without an ability in hand; who fell, when and to what. This is the part everything later rests on.
5. `shared/src/proving/foes.ts`: groups for one person, out of `shared/src/frontline/foes.ts`; and three bosses out of bodies and abilities that exist: one that asks for somebody who holds and somebody who mends, one with helpers that have to be dealt with, one that keeps everybody moving. Written for five, with a table for 3, 5, 10 and 25 (health, blows, how many helpers, how many are marked at once). Take the shape of `shared/src/dungeons/scaling.ts`, not its numbers.
6. `tests/bots/proving/solo.ts`: every class at power 100, 130, 160 against each group for one person: won of 20, seconds, health left. `dress` and `fight` in `tests/bots/frontPower.ts` do nearly all of it.

Stop wherever the limit ends. Write into `docs/guests/proving_ground.md` in ten lines what stands and what comes next, and open the draft pull request (`gh pr create --base source --draft`, title `guest: proving_ground`).

### B. With the seams: a mode one can play
Server: match, gates, start and end, filling up with bots, everybody restored, the meter kept. Page: one window (choose mode, class, power, ranks, talents, sides; start; again), count down, score, the meter after each round. Ground and walls drawn plainly out of pieces that exist. First 1v1, then the single person, then a boss for five, then the rest.

### C. Bots that fight each other
`tests/bots/rotations.ts` has how each class is played against enemies. Against players they need: line of sight, keeping a distance, interrupting, saving the way out, changing target. Then the table that says where the classes stand: each against each in 1v1, all line-ups in 3v3, and for bosses what each class brings.

### D. The classes
What a class feels like in the hand comes first, the table second: is there always something to do, does every key matter, can one see what has hit one, is there an answer to everything. Findings and proposals in `docs/guests/classes.md`, for each class: what it is for, what is missing, what goes. Numbers, costs, times and ranges of what exists: change them in `shared/src/proving/classes.ts`, measured before and after. New abilities, another resource, a new class: a page first, and the second developer says yes.

## What it has to be
- **Players are better than bots.** Take every number out of bots as the slow end.
- The server decides everything; the page asks.
- No names, pictures or maps from other games. Plain words in the windows. No names of people anywhere, the repository becomes public.
- Nobody merges but the keeper. He reads what you hand in the same day; into the owner's version first, online only when he says so.
