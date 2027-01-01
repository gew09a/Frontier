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

## Who is in charge

**You are.** The second developer decides what this mode is and how it plays, and his Claude builds all of it, the parts in the engine as well. The keeper of the game gives specifications and art when asked, reads what is handed in, and merges. What this page says about the how is a suggestion; what the table above says is the order.

**Your own folders:** `packages/shared/src/proving/`, `packages/server/src/world/proving/`, `packages/client/src/ui/proving/`, `packages/client/src/render/env/proving/`, `tests/bots/proving/`, tests called `proving*.test.ts`, `docs/guests/proving_ground.md`, `docs/guests/classes.md`. Branch `guest/proving_ground`.

**The engine, for this piece only:** rule 3 of GUEST.md (nothing but your own files) does not hold here. Change what the mode needs, small and in commits of their own, so that three things stay true:

1. Where the mode is not switched on, everything is as before, in both worlds: the tests there are stay green unchanged.
2. Players can fight each other only in zones of this mode.
3. Class numbers and abilities of yours count in The Crossing and here, never in the first world, which people are playing with saved characters.

Not to be touched, as ever: migrations and what is saved, accounts, the admin page, GitHub's workflows, anything about going online. `node scripts/guest/check.mjs proving_ground` lists the engine files you have changed and is red only for those.

**Where the engine has to give, as far as the keeper has looked** (so that you need not search):

| What | Where |
|---|---|
| Who can hurt whom | `isHostile` and `inCircle(zone, side, ...)` in `server/src/sim/combat/rules.ts`; both go by `kind`. Asked in `damage.ts` (63, 148), `effects.ts` (43 to 48, 166, 182, 243), `auras.ts` 118, `fields.ts` 40. A question to the zone, `zone.rivals?.(a, b)`, that no other zone has, would do |
| Whom a player attacks by himself, and whether he is in a fight | `autoAttack.ts` 43, `resources.ts` 20 to 40: both look only among `zone.enemies` |
| Abilities and their checks | `playerCasts.ts`; pets `companions.ts`; warned ground `telegraphs.ts`; falling `death.ts` (no loss, no loot, no credit here) |
| On the page | whoever asks for `kind === 'enemy'` (36 places in `client/src`): targets, Tab, names and bars, marks on the ground |
| A server with zones of its own | `createWorld(defs, seed, now, { start })` in `server/src/sim/world.ts` takes any zones; `server.ts` 151: with `zones` given WORLD=frontline does not lay out its land. `ZoneId` and `ZONES` in `shared/src/zones.ts`. A start command: copy `scripts/sandbox.mjs` |
| A third choice on the start screen | how the second world stands beside the first: `server/src/neighbour.ts`, `shared/src/which.ts`, `shared/src/frontline/world.ts` |
| Groups over five | `server/src/world/party/parties.ts` |
| Messages | `shared/src/protocol.ts`, `server/src/net/gateway.ts` |
| Class, power, ranks at a word | `server/src/dev/ready.ts`, `gearCommands.ts`; for bots `dress` in `tests/bots/frontPower.ts`, `school` in `tests/bots/school.ts` |
| What classes are made of | `shared/src/data/classes.ts`, `data/abilities/`, `talents/trees/` |

**Art:** the grounds can stand out of pieces that exist (`client/src/render/env/`, `client/src/render/frontline/`). If you want something of the art team for it (walls, pillars, banners, a boss's body, arena props), write in issue 49 what it is, how large, and what it is for. The keeper passes it on and brings you what comes back.

## It goes online

The owner, 1 January: "Let's be sure to include the arena in the railway update tomorrow. We'll be updating that portion faster than the main game, as we'll need to be tweaking classes a lot."

**It is a server of its own, beside the game and not in it:** `PROVING=1 npm start`, from the same build. It takes no database (with one it does not start), saves nothing, knows no accounts and has no developer's commands. So it can be renewed at any hour without anybody being thrown out of the war, and it cannot touch anybody's character. The game's start screen leads there (`ARENA_URL`). Starting it, the machine it runs on and that link are the keeper's (`scripts/start.mjs`, `server/src/config.ts`, `server/src/http/`).

What that asks of the mode:

- **Rooms.** More than one group is there at the same time: several pits at once, each a copy of its ground. Whoever comes in chooses a room or opens one; a room can have a name, so that friends find each other, and `?room=name` leads straight into it. Whoever opened it decides the mode and the bots, everybody else his own class and side. At most some eight rooms; an empty one closes. No state in a module, all of it at the match.
- **People in different houses fight each other.** Everything by the server, nothing trusted from the page, and it has to feel right with 40 to 120 ms of way: `npm run proving -- --latency=120` is how one tries that. What one is hit by has to be seen in time.
- **Small.** 1 GB and one or two processors for the whole of it: some 240 MB with one pit, and a step of the server stays under 20 ms with every room full.
- **Choosing class, power, ranks and gear belongs to the mode, not to the developer's commands**, for online there are none.
- **It is renewed often:** whoever is in a match then comes back by himself into the same room, and the match begins anew.
- **Somebody leaves, loses his line, comes back:** the match says what happens then.

When something of it has been merged and tested, the keeper puts it online the same day.

## Order of work

**Little is left of your limit until about 17:00 today. So: part A only, in this order, each step committed and pushed by itself. Read nothing but this page and the files it names. Run only your own tests. No long measurements, no pictures, no polishing.** Parts B to D after the reset.

### A. What stands by itself (now)

All of it data and pure functions, no socket, no page. `tests/bots/arena.ts` runs the real fight on a stepped clock: `createArena`, and `emptyField` in it shows how a zone is made out of `SANDBOX`. Until the mode has ids of its own your zones take the id `'sandbox'`.

1. `shared/src/proving/grounds.ts`: the two zones as `ZoneDef` (model: `SANDBOX` in `shared/src/zones.ts`; `Collider` in `shared/src/world.ts`). What is higher than 1.6 m breaks the line of sight. Decks and ramps go into `height(x, z)`; `climb` and `cliff` say what is too steep. Where each side starts, for up to five; where a boss stands, where 25 people stand. Test: everybody can walk from his gate to every spot; no start sees another one; no spot is shut in.
2. `shared/src/proving/modes.ts`: the seven modes as a table (id, how many, which ground, how long at most, rounds).
3. `shared/src/proving/match.ts`: one match as a pure state machine: waiting, counting down 5 s, fighting, over (who won, why), again. Best of three for the pit. Out of time: a draw. Somebody leaves: his side is one fewer. Test with made-up events.
4. `shared/src/proving/meter.ts`: pure, out of `GameEvent` (`shared/src/protocol`): for each person and each ability damage, healing, how often, the largest; damage taken and from what; time stunned, rooted, slowed; time without an ability in hand; who fell, when and to what. This is the part everything later rests on.
5. `shared/src/proving/foes.ts`: groups for one person, out of `shared/src/frontline/foes.ts`; and three bosses out of bodies and abilities that exist: one that asks for somebody who holds and somebody who mends, one with helpers that have to be dealt with, one that keeps everybody moving. Written for five, with a table for 3, 5, 10 and 25 (health, blows, how many helpers, how many are marked at once). Take the shape of `shared/src/dungeons/scaling.ts`, not its numbers.
6. `tests/bots/proving/solo.ts`: every class at power 100, 130, 160 against each group for one person: won of 20, seconds, health left. `dress` and `fight` in `tests/bots/frontPower.ts` do nearly all of it.

Stop wherever the limit ends. Write into `docs/guests/proving_ground.md` in ten lines what stands and what comes next, and open the draft pull request (`gh pr create --base source --draft`, title `guest: proving_ground`).

### B. A mode one can play
First that two players can hurt each other, by every ability, in a flat pit after one command (`npm run proving`, nothing saved). Then:
Server: match, gates, start and end, filling up with bots, everybody restored, the meter kept. Page: one window (choose mode, class, power, ranks, talents, sides; start; again), count down, score, the meter after each round. Ground and walls drawn plainly out of pieces that exist. First 1v1, then the single person, then a boss for five, then the rest.

### C. Bots that fight each other
`tests/bots/rotations.ts` has how each class is played against enemies. Against players they need: line of sight, keeping a distance, interrupting, saving the way out, changing target. Then the table that says where the classes stand: each against each in 1v1, all line-ups in 3v3, and for bosses what each class brings.

### D. The classes
What a class feels like in the hand comes first, the table second: is there always something to do, does every key matter, can one see what has hit one, is there an answer to everything. Findings and proposals in `docs/guests/classes.md`, for each class: what it is for, what is missing, what goes. Numbers, costs, times and ranges of what exists: keep what differs in one list that is put over the tables outside the first world (say `shared/src/proving/classes.ts`), measured before and after. New abilities, another resource, a new class: a page first, and the second developer says yes.

## What it has to be
- **Players are better than bots.** Take every number out of bots as the slow end.
- The server decides everything; the page asks.
- No names, pictures or maps from other games. Plain words in the windows. No names of people anywhere, the repository becomes public.
- Nobody merges but the keeper. He reads what you hand in the same day; into the owner's version first, online only when he says so. Hand in often: each part as soon as it can be started.
