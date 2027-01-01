# The classes against each other

What bots found out in the pit, what was changed, and what is proposed. Nobody has judged by hand yet how a class feels; that comes first, and these numbers second.

How to repeat it (each under half a minute on four cores):

    WORLD=frontline npx tsx tests/bots/proving/duels.ts 30 one
    WORLD=frontline PLAIN=1 npx tsx tests/bots/proving/duels.ts 8 three
    WORLD=frontline npx tsx tests/bots/proving/duels.ts 300 five

`SKILL`, `POWER`, `RANK`, `ONLY`, `WHAT=1` (what each ability did), and to try other numbers without touching a table `DAMAGE`, `HEALING`, `EDGE`, `LEAN`.

## What was changed
All of it counts only among people. Against enemies nothing is different, in no world.

- `shared/src/proving/pvp.ts`: blows do 0.35 and healing 0.45 of what they do to enemies. As they were, half of the rounds one against one were over within 9 seconds. Now it is 20, and a tenth last more than 29.
- The same table: nobody is held helpless longer than 3 seconds or nailed down longer than 4, and the same kind again within 15 seconds lasts half, then a quarter, then nothing.
- `shared/src/proving/classes.ts`, `EDGE`: what each tree is worth against people, at rank 1, 4, 10, 13 and 16, evenly in between. Without it the Bulwark won 95 of 100 duels at full rank, because its armour and block were made for bosses, and the Cinderwright 22; at low ranks the Red Harvest won 95.
- The same file, `LEAN`: who hits harder and is hit harder by as much. The Bulwark 15 % more, because in a group nobody could bring him down; the Hearthkeeper 25 % less, because in a group he was the first to fall and his side lost with him.

All tables here are from after 1 January 2027, 20:00 UTC. Before that the bots played a Briarfoot without his knife and a Hearthkeeper who hardly mended anybody, by a fault of ours, and older figures do not compare.

## One against one (bots "good", 30 rounds a pair)
```
30 rounds a pair, bots: good, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -     43%     53%      7%     33%     65%    100%     13%     80%     49%      25
red_harvest        57%       -     53%     40%     43%     88%     53%     37%     40%     51%      23
stormblood         47%     47%       -     47%     87%     50%     63%     17%     67%     53%      23
cinderwright       93%     60%     53%       -     63%      3%     17%     70%      7%     46%      20
starless           67%     57%     13%     37%       -     27%     88%     73%     97%     57%      20
hearthkeeper       35%     12%     50%     97%     73%       -     90%      7%     73%     55%      37
deadeye             0%     47%     37%     83%     12%     10%       -     90%     75%     44%      20
briarfoot          87%     63%     83%     30%     27%     93%     10%       -      7%     50%      20
packbond           20%     60%     33%     93%      3%     27%     25%     93%       -     44%      21

1350 rounds, 47 without a winner; seconds: a tenth under 15, half under 20, a tenth over 38. Measured in 22 s.
```
The same with bots that react at once and never waver (20 rounds a pair):
```
20 rounds a pair, bots: best, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -     25%     45%      0%     75%     60%     95%      8%     90%     50%      25
red_harvest        75%       -     40%     55%     85%     70%     73%     35%     65%     62%      23
stormblood         55%     60%       -     33%     50%     95%     90%     25%     70%     60%      22
cinderwright      100%     45%     68%       -     45%     20%     25%     85%      5%     49%      21
starless           25%     15%     50%     55%       -      0%     10%    100%     20%     34%      20
hearthkeeper       40%     30%      5%     80%    100%       -     95%     15%     80%     56%      38
deadeye             5%     28%     10%     75%     90%      5%       -    100%     55%     46%      20
briarfoot          93%     65%     75%     15%      0%     85%      0%       -     20%     44%      20
packbond           10%     35%     30%     95%     80%     20%     45%     80%       -     49%      20

900 rounds, 69 without a winner; seconds: a tenth under 15, half under 20, a tenth over 37. Measured in 16 s.
```

## Three against three (every line-up of three different trees with no more than one healer)
How often a side with this tree in it wins:
```
  packbond                                        55%  of 448
  red_harvest                                     52%  of 448
  starless                                        52%  of 448
  hearthkeeper                                    50%  of 448
  stormblood                                      49%  of 448
  bulwark                                         49%  of 448
  deadeye                                         48%  of 448
  cinderwright                                    48%  of 448
  briarfoot                                       47%  of 448
672 rounds, 1 without a winner; seconds: a tenth under 23, half under 28, a tenth over 35. Measured in 26 s.
```

## Five against five (line-ups by chance, no tree more than twice, no more than one healer)
```
  deadeye                                         60%  of 291
  packbond                                        53%  of 257
  hearthkeeper                                    52%  of 288
  cinderwright                                    51%  of 290
  red_harvest                                     51%  of 286
  starless                                        49%  of 290
  briarfoot                                       49%  of 253
  stormblood                                      46%  of 275
  bulwark                                         45%  of 285

300 rounds, 1 without a winner; seconds: a tenth under 25, half under 30, a tenth over 39. Measured in 23 s.
```

## Before one has learned everything
Duels won of 100, by rank and power (10 rounds a pair):
```
1/100 bulwar 54% | red_ha 65% | stormb 56% | cinder 37% | starle 31% | hearth 53% | deadey 46% | briarf 53% | packbo 55% | 
1/140 bulwar 38% | red_ha 46% | stormb 45% | cinder 69% | starle 68% | hearth 21% | deadey 49% | briarf 55% | packbo 59% | 
2/100 bulwar 66% | red_ha 69% | stormb 75% | cinder 56% | starle 51% | hearth 88% | deadey 18% | briarf 3% | packbo 24% | 
2/140 bulwar 39% | red_ha 60% | stormb 54% | cinder 64% | starle 59% | hearth 99% | deadey 29% | briarf 13% | packbo 34% | 
4/100 bulwar 49% | red_ha 59% | stormb 63% | cinder 44% | starle 52% | hearth 41% | deadey 48% | briarf 53% | packbo 41% | 
4/140 bulwar 57% | red_ha 44% | stormb 51% | cinder 56% | starle 53% | hearth 60% | deadey 43% | briarf 39% | packbo 47% | 
7/100 bulwar 54% | red_ha 63% | stormb 63% | cinder 36% | starle 42% | hearth 34% | deadey 45% | briarf 71% | packbo 42% | 
7/140 bulwar 56% | red_ha 70% | stormb 65% | cinder 34% | starle 49% | hearth 48% | deadey 32% | briarf 53% | packbo 44% | 
10/100 bulwar 73% | red_ha 64% | stormb 43% | cinder 49% | starle 59% | hearth 34% | deadey 38% | briarf 43% | packbo 49% | 
10/140 bulwar 38% | red_ha 45% | stormb 51% | cinder 46% | starle 43% | hearth 79% | deadey 45% | briarf 59% | packbo 45% | 
13/100 bulwar 61% | red_ha 67% | stormb 55% | cinder 56% | starle 61% | hearth 40% | deadey 35% | briarf 39% | packbo 35% | 
13/140 bulwar 45% | red_ha 36% | stormb 49% | cinder 43% | starle 48% | hearth 66% | deadey 52% | briarf 56% | packbo 55% | 
16/100 bulwar 66% | red_ha 76% | stormb 59% | cinder 56% | starle 79% | hearth 31% | deadey 35% | briarf 23% | packbo 26% | 
16/140 bulwar 57% | red_ha 44% | stormb 51% | cinder 43% | starle 61% | hearth 50% | deadey 43% | briarf 53% | packbo 48% | 
```

## What is still uneven
- **Who beats whom** is steeper than the sum: the Bulwark beats every Deadeye and loses to nearly every Cinderwright, the Briarfoot beats Warriors and Hearthkeeper and loses to the other two Rangers. With other bots some pairs turn round, so part of this is how the bots play and not the class. One number for each tree cannot mend a pair.
- **Duels with a Hearthkeeper are long**: 37 seconds on the average.
- **Rank 2**: Rangers win 3 to 34 %, the Hearthkeeper 88 to 99 %. One lesson makes that much difference there, and it is gone at rank 4.
- **Every talent and crude gear** (rank 16, power 100): Starless 79 %, Briarfoot 23 %. Turning it would cost balance with usual gear.

## Proposals, none of them built
1. **Interrupts for a Warrior without a shield.** Only Shield Bash breaks off a cast, and two of the three trees carry no shield to use it well: they break off 0.1 to 0.2 casts in a round, everybody else 0.4 or more.
2. **A Mage's locked lips.** One Hush or Rattling Shot on any cast stops all of his schools at once. If it stopped only the school that was broken off, he would have a choice to make, and so would the other.
3. **Hearthkeeper's Arcane Mend** is two thirds of his healing (788 of 1199), and he has to stand still for it. A second way to mend on the move would make him less one-sided.
4. **Briarfoot with the knife.** Even now that the bots close in, knives do only 94 of 646 damage; the bow does the rest. If this is to be the one who fights with a knife, the knife has to be worth more and the bow less.
5. **Rage.** A Warrior stands 7 to 8 of his 21 seconds without pressing anything, mostly for want of Rage.

## Not known
- All of it is bots. People run away, wait, and fool each other; expect the classes that live by distance to do better in their hands than here.

## Against bosses: what each class brings
Groups of 25, good bots, power 140, mean of the three bosses, a second while alive (`WHAT=1 SIZES=25 npx tsx tests/bots/proving/bosses.ts 12`). Nothing was changed because of it.
```
               damage  healing  taken
packbond          169        0     12
deadeye           166        0     11
briarfoot         164        0     15
stormblood        135        0     16
red_harvest       134        0     17
cinderwright      122        0     12
starless          116        0     12
bulwark            94        0     36
hearthkeeper       16       55     13
```
The three rangers do about a quarter more than the warriors and two fifths more than the mages, from far away and with less taken. Nobody has asked for a change; it is the first thing to look at when the classes are balanced against enemies, which also counts outside this mode.
