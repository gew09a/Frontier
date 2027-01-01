# The Proving Ground

What stands, what was chosen, and what comes next. The job itself: [../PROVING_GROUND.md](../PROVING_GROUND.md).

## Order
The second developer wants the pit (1v1, 3v3, 5v5) finished before anything about bosses. So steps A.5 and A.6 (foes, bots against foes) wait; grounds, modes, match and meter are made for both.

## What stands: the pit is complete
`npm run proving`, then the address it prints. R starts, U chooses. `-- --lan` for others in the same network, `-- --latency=120` for somebody far away.

- **Ground** (`shared/src/proving/grounds.ts`): 60 by 44 m with eight sides of different length. A deck 2.6 m high against the north wall, two ramps, an edge to jump off; a lane 2 m deep in the south that hides whoever keeps to its side; eight things to step behind. Drawn from what there is (`client/src/render/env/proving/`).
- **Rules** (`modes.ts`, `match.ts`, `meter.ts`, `kits.ts`, `pvp.ts`, `classes.ts`): pure, each with its test.
- **Engine**: `Zone.duel` says whose blows count against whom; null everywhere else, and then every path is the old one. `Zone.proving` is the match that is played in a zone.
- **Server** (`server/src/world/proving/`): sides, gates, gear and talents, rounds, the report. Nothing is saved.
- **Bots** (`bots/`): by the same keys as people; they read what an ability is worth from the tables, so they play whatever is changed.
- **Page** (`client/src/ui/proving/`): window, score, countdown, the other side's health and casts, what everybody did after each round.
- **Measuring**: `tests/bots/proving/duels.ts`; results and proposals in [classes.md](classes.md).

## It goes online later
- A match keeps all of its state at its zone: `openProving(world, zone)`. A test plays two at the same time in two copies.
- One way in (`enter`) and one way out (`leave`). That is where the keeper's part goes that keeps somebody's own character apart.
- Whoever loses his line is out of the round. His side goes on; if nobody is left on it, the others have won. When he comes back he stands up in the next round, in an empty place or in that of a bot.
- Tried in a real browser over a network address with 120 ms of way, two people.
- Still to be done before strangers meet: everybody in a ground may set everything (start, mode, bots), which is right for a bench among friends and wrong for a queue.

## Chosen
- The pit is not the same on both sides, so the sides change gates after every round. By foot the middle, the deck and the lane are equally far from both gates (within 7 %; the test measures it).
- Somebody alone is a mode of its own, so the table has eight.
- Whoever falls in the same tick falls at the same time: a round nobody wins.
- Whoever comes in the middle of a round stands up in the next one.
- **No third choice on the start screen.** It would need a third server beside the two, and by the page there is no room for one online. It belongs there when the mode runs inside the server of The Crossing.
- R does nothing in the middle of a fight between people, so that nobody ends it for the other by mistake.
