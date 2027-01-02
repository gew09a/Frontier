# The Proving Ground

What stands, what was chosen, and what comes next. The job itself: [../PROVING_GROUND.md](../PROVING_GROUND.md).

## Order
First the pit (1v1, 3v3, 5v5), then bosses and the field. Both stand now.

## What stands: the pit is complete
`npm run proving`, then the address it prints. R starts, U chooses. `-- --lan` for others in the same network, `-- --latency=120` for somebody far away.

- **Ground** (`shared/src/proving/grounds.ts`): 60 by 44 m with eight sides of different length. A deck 2.6 m high against the north wall, two ramps, an edge to jump off; a lane 2 m deep in the south that hides whoever keeps to its side; eight things to step behind. Drawn from what there is (`client/src/render/env/proving/`).
- **Rules** (`modes.ts`, `match.ts`, `meter.ts`, `kits.ts`, `pvp.ts`, `classes.ts`): pure, each with its test.
- **Engine**: `Zone.duel` says whose blows count against whom; null everywhere else, and then every path is the old one. `Zone.proving` is the match that is played in a zone.
- **Server** (`server/src/world/proving/`): sides, gates, gear and talents, rounds, the report. Nothing is saved.
- **Bots** (`bots/`): by the same keys as people; they read what an ability is worth from the tables, so they play whatever is changed.
- **Page** (`client/src/ui/proving/`): window, score, countdown, the other side's health and casts, what everybody did after each round.
- **Measuring**: `tests/bots/proving/duels.ts`; results and proposals in [classes.md](classes.md).

## What stands: the field
U, then "A boss for 3, 5, 10 or 25" or "Alone". R starts; whoever does not go to the enemies has them coming to him after 10 seconds (bosses) or 8 (groups). Everybody in the match goes along from the pit to the field and back, and keeps what he was.

- **Ground**: 120 by 90 m, open and level, a wall round it, nothing to hide behind. Drawn in `client/src/render/env/proving/field.ts` and `beyond.ts`.
- **Three bosses** (`shared/src/proving/bosses.ts`, `bossFoes.ts`), out of bodies and abilities that exist. Each has a table for 3, 5, 10 and 25: health, blows, helpers, how many are marked at once.
  - Stone Golem: hits hard, so it needs somebody who holds and somebody who mends. Repairs himself unless he is interrupted. From ten on he breaks armor, and two have to take turns.
  - Vhar Warchief: calls helpers and takes 70 % less while they stand.
  - Storm Elemental: hits softly; marks, rings and gusts keep everybody moving.
  - Below 30 % health everything comes faster; after 80 % of the time he is enraged.
- **Alone** (`foes.ts`): one, two, a pack with a caster, hounds, a heavy one with helpers, ten waves that grow (40 % of the health back in between), or any ordinary enemy of the game, one to five of them. Leaders and bosses of other places are not in that list: one meets them where they are at home.
- **Server** (`server/src/world/proving/field/`): `director.ts` is the boss's timetable, `field.ts` puts everybody up and takes them down. Nobody earns anything there, and whoever watches is never hit.
- **Bots** (`bots/raider.ts`): hold, mend, interrupt, kill helpers first, step out of what is drawn on the ground, each as well as his skill allows.
- **Page**: small bars for everybody outside one's own party of five, the enemies' health and casts at the right, the same report at the end.

### Measured
`WORLD=frontline npx tsx tests/bots/proving/bosses.ts 20` (`WHAT=1` for what each class did, `SKILL`, `POWER`, `ONLY`, `SIZES`), and `solo.ts` for one person. `tuneBosses.ts` looks for numbers; the table is written by hand.

Aim: good bots win about three of four and somebody falls in most large fights; beginners lose; flawless ones win. Won of 20, seconds when won, how many fell:
```
               3 people          5 people          10 people         25 people
golem       75%  196 s  0.8   80%  192 s  1.2   80%  179 s  4.3   65%  213 s 18.3
warchief    80%  191 s  0.6   70%  187 s  1.8   90%  186 s  1.7   85%  181 s  9.1
storm       80%  193 s  0.8   80%  196 s  1.8   80%  210 s  5.2   90%  188 s 13.6
```
- Beginners (8 fights each): 0 to 38 %. Flawless: 88 to 100 %.
- Without a healer none of the three falls to five people. Without a tank neither the golem nor the warchief does; the elemental does in three of four. (Measured before the last small change to the bots.)
- At power 100 golem and warchief are too easy for 10 and 25 (12 of 12). At 170 it is 50 to 88 %.
- A tick costs at most half a millisecond with 25 bots.

One person, good bots:
```
20 fights each, bots: good, rank 16. Won, seconds, health left when won; for the waves how many of ten were reached

Power 100
                               one                 two                pack              hounds               heavy               waves
bulwark          100%   11 s   87%   100%   19 s   43%   100%   20 s   52%   100%   15 s   47%   100%   27 s   46%     0%  137 s   9.2
red_harvest      100%    9 s   81%   100%   14 s   47%   100%   16 s   41%   100%   13 s   43%   100%   21 s   42%     0%  101 s   8.7
stormblood       100%    8 s   83%   100%   14 s   46%   100%   15 s   42%   100%   12 s   44%   100%   20 s   43%     0%   94 s   8.4
cinderwright     100%    8 s   73%   100%   13 s   69%   100%   20 s   33%   100%    9 s   77%   100%   21 s   81%     0%   62 s   5.7
starless         100%    8 s   73%   100%   13 s   73%   100%   21 s   30%   100%   10 s   72%   100%   20 s   84%     0%   82 s   6.7
hearthkeeper     100%   11 s   96%   100%   23 s   93%    90%   62 s   92%   100%   14 s   90%   100%   32 s  100%     0%  292 s   7.0
deadeye          100%    6 s   89%   100%   13 s   66%   100%   16 s   49%   100%   12 s   71%   100%   19 s   87%    95%  148 s  10.0
briarfoot        100%    8 s   59%    75%   14 s   30%   100%   17 s   34%   100%   12 s   31%   100%   18 s   42%     0%   71 s   7.0
packbond         100%    7 s   89%   100%   13 s   77%   100%   16 s   43%   100%   14 s   57%   100%   18 s   74%    70%  146 s   9.8
all              100%    8 s   81%    97%   15 s   61%    99%   23 s   46%   100%   12 s   59%   100%   22 s   67%    18%  126 s   8.0

Power 130
                               one                 two                pack              hounds               heavy               waves
bulwark          100%   14 s   84%   100%   24 s   31%   100%   24 s   41%   100%   19 s   34%   100%   34 s   30%     0%  123 s   7.5
red_harvest      100%   11 s   76%   100%   18 s   32%   100%   18 s   40%   100%   14 s   33%   100%   23 s   31%     0%   87 s   7.0
stormblood       100%   10 s   74%   100%   17 s   30%   100%   17 s   43%   100%   14 s   35%   100%   23 s   28%     0%   90 s   7.4
cinderwright     100%   10 s   74%   100%   15 s   57%    70%   23 s   14%   100%   10 s   71%   100%   24 s   67%     0%   66 s   5.4
starless         100%    9 s   74%   100%   16 s   55%    75%   21 s   18%   100%   14 s   64%   100%   21 s   84%     0%   74 s   5.7
hearthkeeper     100%   12 s  100%   100%   48 s   99%   100%   86 s   95%   100%   23 s   91%   100%   37 s   93%    40%  504 s   9.4
deadeye          100%    8 s   83%   100%   16 s   59%   100%   18 s   40%   100%   14 s   56%   100%   20 s   71%     5%  131 s   8.8
briarfoot        100%    9 s   58%   100%   17 s   16%    95%   19 s   24%    90%   16 s   21%   100%   20 s   36%     0%   69 s   6.4
packbond         100%    9 s   80%   100%   16 s   63%   100%   19 s   36%   100%   15 s   55%   100%   22 s   74%    15%  134 s   8.8
all              100%   10 s   78%   100%   21 s   49%    93%   27 s   41%    99%   16 s   52%   100%   25 s   57%     7%  142 s   7.4

Power 160
                               one                 two                pack              hounds               heavy               waves
bulwark          100%   16 s   83%   100%   27 s   33%   100%   28 s   40%   100%   21 s   33%   100%   37 s   29%     0%  126 s   7.0
red_harvest      100%   11 s   75%   100%   19 s   29%   100%   20 s   39%   100%   16 s   32%   100%   25 s   29%     0%   90 s   7.0
stormblood       100%   10 s   75%   100%   18 s   29%   100%   19 s   41%   100%   15 s   38%   100%   25 s   28%     0%   91 s   7.3
cinderwright     100%   10 s   78%   100%   18 s   47%    45%   23 s   15%   100%   13 s   72%   100%   26 s   62%     0%   69 s   5.4
starless         100%   11 s   77%   100%   16 s   55%    75%   23 s   22%   100%   16 s   64%   100%   28 s   76%     0%   76 s   5.5
hearthkeeper     100%   14 s   99%   100%   53 s  100%   100%   97 s   96%   100%   23 s   85%   100%   45 s  100%     5%  567 s   9.1
deadeye          100%   10 s   83%   100%   17 s   58%   100%   21 s   35%   100%   15 s   53%   100%   22 s   67%     0%  126 s   8.3
briarfoot        100%   10 s   58%   100%   18 s   19%   100%   20 s   25%    75%   17 s   15%   100%   23 s   27%     0%   76 s   6.3
packbond         100%    9 s   82%   100%   18 s   57%   100%   20 s   42%   100%   16 s   59%   100%   24 s   66%    15%  141 s   8.6
all              100%   11 s   79%   100%   23 s   47%    91%   30 s   41%    97%   17 s   51%   100%   28 s   54%     2%  151 s   7.2
```
Nobody is meant to get through all ten waves easily; what counts is how far one comes. The pack is hardest for the two mages who do damage: their bot does not put one of the three out of the fight.

### Not done
- No person has judged yet how the bosses feel; the numbers come from bots.
- A real graphics card is not measured.

## What stands: rooms
`PROVING=1 npm start`, or `npm run proving`. At the door one chooses a room or opens one; `?room=name` has it chosen already, and the address always names the room one is in. In the window (U) at the top: who decides, a link to copy, the other rooms.

**To show a friend your room:** press U and then "Copy link", and send your friend what was copied. Whoever opens it gives a name, presses Play and is in your room.

- **A room** (`server/src/world/proving/rooms.ts`) is a copy of the pit and one of the field, each with its own match (`openProving(world, zone, room)`). It is there as long as somebody is in it, and then gone as a whole. At most eight, 30 people in each. What is said aloud is heard in one's own room only.
- **Whoever has been there longest decides** mode, bots, boss, stop and beginning anew. Everybody decides his own class, gear, rank and side, and may begin when nothing is being fought. When the first one leaves, the next has the say.
- **Somebody loses his line:** he is out of the round and his side goes on; if nobody is left on it, the others have won. He is back in the same room with what he was and stands up in the next round, in an empty place or in that of a bot. The say he has lost, unless he was alone.
- **The server is renewed:** every page knocks until the new one answers and comes back into its room with what it was (`client/src/game/arenaBack.ts`, kept in the tab). Whoever is back first brings the mode, the bots and the boss along; six seconds later the match begins anew. The same after a page is loaded anew.
- `GET /api/rooms` is what the door asks: name, mode, whether there is a fight, how many people. No names of people.

Measured: eight rooms on one processor, every place taken by good bots, without the work of sending it to people.
```
             a step on average   95 of 100 under   99 of 100 under   longest   memory in use (whole process)
5 against 5        3.6 ms             8.5 ms           13.9 ms        99 ms     120 MB (309 MB)
boss for 25        4.6 ms             7.2 ms           10.1 ms        16 ms     135 MB (410 MB)
```
The single long steps come right at the beginning, while nothing has been compiled yet. A room without a fight costs about 0.25 MB, and is opened in 4 ms.

Played in two real browsers against the built server: open a room, come in by its address, change class, start, renew the server in the middle of the fight, both back and fighting again, one page loaded anew.

### Not done
- Nobody can be sent out of a room, and a room cannot be shut to strangers.
- Many real lines at once have not been measured, only the fight itself.

## Chosen
- The pit is not the same on both sides, so the sides change gates after every round. By foot the middle, the deck and the lane are equally far from both gates (within 7 %; the test measures it).
- Somebody alone is a mode of its own, so the table has eight.
- Whoever falls in the same tick falls at the same time: a round nobody wins.
- Whoever comes in the middle of a round stands up in the next one.
- `?room=name` chooses the room, and one still gives a name and presses Play: whoever follows a link for the first time has no name yet.
- Nobody is asked for a room's name: left empty it is "Room 1" and so on.
- R does nothing in the middle of a fight between people, so that nobody ends it for the other by mistake.
