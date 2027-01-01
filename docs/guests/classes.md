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
- The same file, `LEAN`: the Bulwark hits people 15 % harder and is hit by them 15 % harder. Alone that changes little; in a group it took away what made him worth more than the others, that nobody could bring him down.

## One against one (bots "good", 30 rounds a pair)
```
30 rounds a pair, bots: good, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -     50%     65%      3%     30%     43%    100%     52%     80%     53%      23
red_harvest        50%       -     63%     43%     43%     97%     35%     57%     40%     54%      21
stormblood         35%     37%       -     37%     70%     97%     37%     27%     60%     50%      21
cinderwright       97%     57%     63%       -     58%     47%     10%     15%      7%     44%      18
starless           70%     57%     30%     42%       -     30%     90%     93%     97%     64%      18
hearthkeeper       57%      3%      3%     53%     70%       -     53%     90%     63%     49%      25
deadeye             0%     65%     63%     90%     10%     47%       -     60%     85%     53%      19
briarfoot          48%     43%     73%     85%      7%     10%     40%       -     75%     48%      19
packbond           20%     60%     40%     93%      3%     37%     15%     25%       -     37%      19

1350 rounds, 19 without a winner; seconds: a tenth under 15, half under 20, a tenth over 27. Measured in 18 s.
```
The same with bots that react at once and never waver (20 rounds a pair):
```
20 rounds a pair, bots: best, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -     25%     55%      0%     60%     70%     65%     20%     90%     48%      23
red_harvest        75%       -     50%     60%     80%     90%     50%     70%     60%     67%      21
stormblood         45%     50%       -     15%     35%     80%     55%     35%     68%     48%      21
cinderwright      100%     40%     85%       -     45%     70%     15%     25%      0%     48%      18
starless           40%     20%     65%     55%       -     50%     10%     23%     20%     35%      18
hearthkeeper       30%     10%     20%     30%     50%       -     30%     40%     45%     32%      25
deadeye            35%     50%     45%     85%     90%     70%       -     70%     65%     64%      18
briarfoot          80%     30%     65%     75%     78%     60%     30%       -     57%     59%      19
packbond           10%     40%     33%    100%     80%     55%     35%     43%       -     49%      19

900 rounds, 46 without a winner; seconds: a tenth under 15, half under 20, a tenth over 26. Measured in 15 s.
```

## Three against three (every line-up of three different trees with no more than one healer)
How often a side with this tree in it wins:
```
  bulwark                                         55%  of 448
  deadeye                                         53%  of 448
  starless                                        52%  of 448
  packbond                                        52%  of 448
  hearthkeeper                                    51%  of 448
  cinderwright                                    50%  of 448
  red_harvest                                     48%  of 448
  briarfoot                                       46%  of 448
  stormblood                                      43%  of 448
672 rounds, 1 without a winner; seconds: a tenth under 23, half under 28, a tenth over 36. Measured in 26 s.
```

## Five against five (line-ups by chance, no tree more than twice, no more than one healer)
```
  deadeye                                         56%  of 291
  packbond                                        53%  of 257
  cinderwright                                    53%  of 290
  briarfoot                                       50%  of 253
  red_harvest                                     48%  of 286
  bulwark                                         48%  of 285
  starless                                        47%  of 290
  stormblood                                      47%  of 275
  hearthkeeper                                    47%  of 288

300 rounds, 1 without a winner; seconds: a tenth under 24, half under 30, a tenth over 39. Measured in 23 s.
```

## Before one has learned everything
Duels won of 100, by rank and power (10 rounds a pair):
```
1/100 bulwar 63% | red_ha 57% | stormb 57% | cinder 34% | starle 38% | hearth 59% | deadey 45% | briarf 48% | packbo 50% | 
1/140 bulwar 45% | red_ha 43% | stormb 47% | cinder 64% | starle 63% | hearth 26% | deadey 49% | briarf 54% | packbo 59% | 
2/100 bulwar 69% | red_ha 64% | stormb 69% | cinder 56% | starle 53% | hearth 84% | deadey 14% | briarf 16% | packbo 25% | 
2/140 bulwar 40% | red_ha 59% | stormb 53% | cinder 64% | starle 62% | hearth 94% | deadey 21% | briarf 31% | packbo 27% | 
4/100 bulwar 46% | red_ha 52% | stormb 55% | cinder 48% | starle 53% | hearth 50% | deadey 48% | briarf 47% | packbo 52% | 
4/140 bulwar 49% | red_ha 36% | stormb 48% | cinder 57% | starle 51% | hearth 64% | deadey 43% | briarf 52% | packbo 51% | 
6/100 bulwar 56% | red_ha 67% | stormb 65% | cinder 39% | starle 35% | hearth 38% | deadey 38% | briarf 68% | packbo 44% | 
6/140 bulwar 65% | red_ha 72% | stormb 59% | cinder 47% | starle 43% | hearth 44% | deadey 27% | briarf 58% | packbo 35% | 
8/100 bulwar 59% | red_ha 57% | stormb 54% | cinder 44% | starle 49% | hearth 31% | deadey 52% | briarf 63% | packbo 41% | 
8/140 bulwar 51% | red_ha 64% | stormb 65% | cinder 30% | starle 48% | hearth 36% | deadey 39% | briarf 64% | packbo 52% | 
10/100 bulwar 74% | red_ha 59% | stormb 52% | cinder 46% | starle 57% | hearth 43% | deadey 39% | briarf 40% | packbo 41% | 
10/140 bulwar 41% | red_ha 44% | stormb 55% | cinder 48% | starle 49% | hearth 56% | deadey 55% | briarf 63% | packbo 41% | 
12/100 bulwar 74% | red_ha 54% | stormb 44% | cinder 60% | starle 77% | hearth 38% | deadey 43% | briarf 28% | packbo 33% | 
12/140 bulwar 46% | red_ha 36% | stormb 43% | cinder 46% | starle 61% | hearth 55% | deadey 63% | briarf 55% | packbo 45% | 
13/100 bulwar 66% | red_ha 65% | stormb 51% | cinder 52% | starle 51% | hearth 44% | deadey 44% | briarf 41% | packbo 38% | 
13/140 bulwar 36% | red_ha 39% | stormb 43% | cinder 46% | starle 49% | hearth 66% | deadey 55% | briarf 63% | packbo 55% | 
14/100 bulwar 59% | red_ha 71% | stormb 54% | cinder 42% | starle 75% | hearth 40% | deadey 43% | briarf 35% | packbo 31% | 
14/140 bulwar 39% | red_ha 40% | stormb 50% | cinder 43% | starle 60% | hearth 55% | deadey 59% | briarf 57% | packbo 48% | 
15/100 bulwar 57% | red_ha 78% | stormb 59% | cinder 46% | starle 86% | hearth 29% | deadey 40% | briarf 31% | packbo 24% | 
15/140 bulwar 38% | red_ha 43% | stormb 53% | cinder 41% | starle 61% | hearth 53% | deadey 59% | briarf 57% | packbo 45% | 
16/100 bulwar 63% | red_ha 72% | stormb 54% | cinder 51% | starle 87% | hearth 29% | deadey 44% | briarf 31% | packbo 19% | 
16/140 bulwar 54% | red_ha 45% | stormb 48% | cinder 44% | starle 70% | hearth 50% | deadey 56% | briarf 52% | packbo 33% | 
```

## What is still uneven
- **Who beats whom** is steeper than the sum: the Bulwark beats nearly every Deadeye and loses to nearly every Cinderwright, the Starless beats the three Rangers. With bots at their best the Starless loses to Rangers instead. So part of this is how the bots play and not the class. One number for each tree cannot mend a pair.
- **Rank 2**: Rangers win 14 to 31 %, the Hearthkeeper 84 to 94 %. One lesson makes that much difference there, and it is gone at rank 4.
- **Every talent and crude gear** (rank 16, power 100): Starless 87 %, Packbond 19 %. Nobody in The Crossing is like that for long, and turning it would cost balance with usual gear.

## Proposals, none of them built
1. **Interrupts for a Warrior without a shield.** Only Shield Bash breaks off a cast, and two of the three trees carry no shield to use it well: they break off 0.1 to 0.2 casts in a round, everybody else 0.5 to 1.2.
2. **A Mage's locked lips.** One Hush or Rattling Shot on any cast stops all of his schools at once. If it stopped only the school that was broken off, he would have a choice to make, and so would the other.
3. **Hearthkeeper's Arcane Mend** is nearly all of his healing (313 of 467). A second way to mend on the move would make him less one-sided.
4. **Briarfoot with the knife.** It shoots like the other Rangers: knives do 27 of 644 damage. The bots may be at fault; try it by hand first.
5. **Rage.** A Warrior stands 7 to 8 of his 21 seconds without pressing anything, mostly for want of Rage.

## Not known
- All of it is bots. People run away, wait, and fool each other; expect the classes that live by distance to do better in their hands than here.

