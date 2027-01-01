# The classes against each other

What bots found out in the pit, what was changed, and what is proposed. Nobody has judged by hand yet how a class feels; that comes first, and these numbers second.

How to repeat it (each under 20 seconds on four cores):

    WORLD=frontline npx tsx tests/bots/proving/duels.ts 20 one
    WORLD=frontline PLAIN=1 npx tsx tests/bots/proving/duels.ts 5 three

`SKILL`, `POWER`, `RANK`, `ONLY`, `WHAT=1` (what each ability did), and to try other numbers without touching a table `DAMAGE`, `HEALING`, `EDGE`.

## What was changed
All of it counts only among people. Against enemies nothing is different, in no world.

- `shared/src/proving/pvp.ts`: blows do 0.35 and healing 0.45 of what they do to enemies. As they were, half of the rounds one against one were over within 9 seconds. Now it is 20, and a tenth last more than 29.
- The same table: nobody is held helpless longer than 3 seconds or nailed down longer than 4, and the same kind again within 15 seconds lasts half, then a quarter, then nothing.
- `shared/src/proving/classes.ts`: one number for each tree. Without it the Bulwark won 95 of 100 duels, because its armour and block were made for bosses, and the Cinderwright 22.

## One against one (bots "good", 20 rounds a pair)
```
20 rounds a pair, bots: good, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -     10%     55%     10%     30%     15%     45%     30%     55%     31%      27
red_harvest        90%       -     65%     40%     40%    100%     33%     55%     40%     58%      21
stormblood         45%     35%       -     40%     75%     95%     40%     30%     60%     53%      21
cinderwright       90%     60%     60%       -     63%     45%     10%     13%      0%     43%      18
starless           70%     60%     25%     38%       -     35%     95%     90%     95%     63%      18
hearthkeeper       85%      0%      5%     55%     65%       -     45%     85%     60%     50%      25
deadeye            55%     68%     60%     90%      5%     55%       -     55%     85%     59%      19
briarfoot          70%     45%     70%     88%     10%     15%     45%       -     78%     53%      20
packbond           45%     60%     40%    100%      5%     40%     15%     23%       -     41%      20

900 rounds, 9 without a winner; seconds: a tenth under 15, half under 20, a tenth over 29. Measured in 14 s.
```
The same with bots that react at once and never waver (12 rounds a pair):
```
12 rounds a pair, bots: best, power 140, rank 16. How often the one on the left wins.
                bulwar  red_ha  stormb  cinder  starle  hearth  deadey  briarf  packbo     all  seconds
bulwark              -      0%      8%      8%     67%     25%     75%     42%     88%     39%      25
red_harvest       100%       -     50%     67%     75%     83%     58%     58%     50%     68%      22
stormblood         92%     50%       -      8%     33%     83%     50%     42%     71%     54%      22
cinderwright       92%     33%     92%       -     42%     58%     25%     17%      0%     45%      18
starless           33%     25%     67%     58%       -     42%      8%     17%     25%     34%      18
hearthkeeper       75%     17%     17%     42%     58%       -     33%     42%     50%     42%      25
deadeye            25%     42%     50%     75%     92%     67%       -     58%     50%     57%      19
briarfoot          58%     42%     58%     83%     83%     58%     42%       -     58%     60%      19
packbond           13%     50%     29%    100%     75%     50%     50%     42%       -     51%      19

540 rounds, 32 without a winner; seconds: a tenth under 15, half under 21, a tenth over 28. Measured in 10 s.
```

## Three against three (every line-up of three different trees with no more than one healer)
How often a side with this tree in it wins:
```
  bulwark                                         64%  of 280
  hearthkeeper                                    54%  of 280
  deadeye                                         51%  of 280
  packbond                                        49%  of 280
  red_harvest                                     48%  of 280
  cinderwright                                    48%  of 280
  starless                                        48%  of 280
  briarfoot                                       47%  of 280
  stormblood                                      43%  of 280
420 rounds, 0 without a winner; seconds: a tenth under 23, half under 28, a tenth over 37. Measured in 18 s.
```

## What is still uneven
- **Who beats whom** is steeper than the sum: Starless beats the three Rangers, Bulwark loses to Red Harvest, Hearthkeeper to both other Warriors. With bots at their best, Starless loses to Rangers instead. So part of this is how the bots play and not the class.
- **The Bulwark is weak alone (31 %) and strong in a group of three (64 %).** One number cannot mend both. It stands in between on purpose.
- **Low ranks are not fair.** At rank 1 and at rank 10 (crude gear, no talents) the Red Harvest wins 95 %, the Starless 18 and 25 %. A warrior's first abilities are enough for him; a mage has not learned yet what keeps a blade away (Frost Nova, Glass Ward, Hush). The numbers above fit whoever has his talents.
- Best gear (power 170) changes little: everybody between 36 and 74 %.

## Proposals, none of them built
1. **Interrupts for a Warrior without a shield.** Only Shield Bash breaks off a cast, and two of the three trees carry no shield to use it well: they break off 0.1 to 0.2 casts in a round, everybody else 0.5 to 1.2.
2. **A Mage's locked lips.** One Hush or Rattling Shot on any cast stops all of his schools at once. If it stopped only the school that was broken off, he would have a choice to make, and so would the other.
3. **Hearthkeeper's Arcane Mend** is nearly all of his healing (313 of 467). A second way to mend on the move would make him less one-sided.
4. **Briarfoot with the knife.** It shoots like the other Rangers: knives do 27 of 644 damage. The bots may be at fault; try it by hand first.
5. **Rage.** A Warrior stands 7 to 8 of his 21 seconds without pressing anything, mostly for want of Rage.

## Not known
- All of it is bots. People run away, wait, and fool each other; expect the classes that live by distance to do better in their hands than here.
- Five against five has been played but not measured.
