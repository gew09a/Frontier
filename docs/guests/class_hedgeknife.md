# The Hedgeknife: one who guards, one who mends, one who hurts, with a blade in each hand

A design only, no code. The idea of putting these three together is a player's. It joins two designs we had apart: the Fencer (a tank who dodges and parries) and Bindweed (who heals by doing damage). The third tree is new.

## Why one class
- **It fills three gaps with one new class:** a tank who avoids, a healer who hurts, and somebody who chooses between the knife and the bottle. As two pieces they were a fourth class and a fourth tree for the mage.
- **Three trees is what a class has here.** `TreeId` and `talents.test.ts` say three. Bindweed as the mage's fourth tree would have needed that changed.
- **They share a way of fighting.** All three stand close, in leather, with a dagger or a sword in each hand. Stand-In turns those blades into not being hit, Bindweed into health for others, Nightcap into a quick death or a slow one.
- **What it costs:** Bindweed has to wait for a whole new class, and a class is named in more than 160 files. If the healer is wanted soon, the mage's tree is still the shorter way.

## What it feels like
Every district has somebody who is not a physician. He lives where the road leaves the village. He mends what the physician will not look at. For a fee he turns up at dawn and fights the duel you got yourself into. For a little more he sees to it that the other gentleman does not wake up for it.

It is one trade. The same hedge gives the bandage and the other thing, and the knife is the same knife.

Voice: courteous, tired, exact. Muck under the nails. He thanks people for missing. No spirits of the forest, and no guild of shadows either.

Leather. Two daggers, two swords, or one of each. **All three trees fight up close.**

**Two blades:** the left hand swings too, for half. Without a blade in the left hand he cannot parry.

## What all three have
- **Nerve**, a bar of 100. It comes back at 4 a second in a fight, like the ranger's Focus but slower, and rests at 50 outside of one. A dodge or a parry gives 10. A blow that lands gives nothing.
- **Dodge** 10% and **parry** 20%. A dodge lets an ordinary attack miss altogether; that is in the game already. Parry is new: a physical blow **from the front half** loses 60%, heavy ones too.
- **8% more speed on foot**, always.

| Level | Ability | Price, rest | What it does |
|---|---|---|---|
| 1 | **Plain Thrust** | no price, 3 s | Base 6, coeff 0.70, within 3 m. Gives 8 Nerve. |
| 1 | **Handful of Thorns** | no price, 3 s | Base 4, coeff 0.45, up to 20 m, nature. Gives 4 Nerve. To fetch something, or when he cannot be close just now. Too weak to live on. |
| 2 | **In Your Place** | stance | Twice the attention. Takes and deals 5% less. Turns on Reading and Exposed (see Stand-In). |
| 3 | **Flat of the Hand** | no price, 12 s | Breaks a cast within 4 m, no new one for 3 s. Off the global rest. |
| 4 | **Your Quarrel Is With Me** | no price, 8 s | Taunt, 20 m. |
| 5 | **Answer** | no price, 1 s | Only within 4 s of a dodge or a parry, off the global rest: base 5, coeff 0.60 to whoever swung, with three times the attention. |
| 6 | **Set the Blade** | 15 Nerve, 10 s | For 1.2 s the next physical blow from the front is parried for certain, a warned one too if it is aimed at him and not at the floor. Off the global rest. |
| 8 | **Half Turn** | 20 Nerve, 6 s | The blade goes round once: base 5, coeff 0.65 to all within 5 m, up to 8. |
| 10 | **Allow Me** | 15 Nerve, 20 s | Up to 20 m to a friend. The next blow aimed at that friend within 4 s comes to him instead, and he may parry it. Not shapes on the ground. |
| 12 | **Mind the Step** | no price, 10 s | Up to 15 m to an enemy, and he ends in front of it, facing it. |
| 14 | **Cloak Over the Arm** | 20 Nerve, 30 s | 6 s of 40% less from magic. |
| 18 | **Clear Head** | no price, 90 s | For 8 s every ordinary attack from the front is dodged or parried, half and half. |
| 22 | **Hamstring** | 15 Nerve, 10 s | Base 3, coeff 0.35, and the target walks at half speed for 6 s. |
| 26 | **Salute** | no price, 60 s | He stands still for a moment, on purpose, in a fight: 40 Nerve at once. |

## The trees
23, 25 and 25 talents, 59, 56 and 61 points, in the shape `talents.test.ts` asks for.

### Stand-In (guards)
*"You may go home now. He will be fighting me."* The Fencer as he was. He holds his place like any tank, is hit less often, and what does land hurts.

- **Reading**, only in the stance: every ordinary physical blow that lands in full gives 15% more chance to parry the next, up to four steps. The first one he avoids sets it back. Bad luck ends itself.
- **Exposed**, only in the stance: every Answer makes the enemy take 2% more damage from everybody for 10 s, up to three steps. At three it also casts 15% slower. Several of him do not add up.
- **Bad at:** magic, and enemies at his back. Shapes on the ground are never parried. He walks out of them like everybody else.

| Level | Ability | Price, rest | What it does |
|---|---|---|---|
| 15 | **Thank You** | 30 Nerve, 12 s | Stand-In. The next three parries each heal 3% of his health. The only healing he has worth the name. |
| 25 | **One at a Time** | no price, 40 s | Stand-In. Everything within 9 m has to deal with him for 4 s, and for that long he parries from behind as well. |
| 40 | **Paid in Full** | no price, 120 s | Stand-In. For 10 s a parry takes the whole blow and Answer needs no opening. |

| Row | Col | Talent | Points | Needs | What it does |
|---|---|---|---|---|---|
| 0 | 0 | Supple Leather | 5 |  | Armor worth 3% more per point. |
| 0 | 1 | Wrist, Not Arm | 5 |  | 3% more chance to parry per point. |
| 0 | 2 | Weight on the Back Foot | 5 |  | 2% more chance to dodge per point. |
| 1 | 0 | Louder Than He Looks | 2 |  | Answer draws 15% more attention per point. |
| 1 | 1 | Seen That One Before | 3 | Wrist, Not Arm | Reading adds 1% more per step and point. |
| 1 | 3 | Eats Properly | 3 |  | 2% more health per point. |
| 2 | 1 | Polite Refusal | 1 | Seen That One Before | Teaches Thank You. |
| 2 | 2 | Catches the Light | 2 | Weight on the Back Foot | A dodge gives 3 more Nerve per point. |
| 2 | 3 | Heavy Lining | 3 | Eats Properly | Magic does 3% less to him per point. |
| 3 | 0 | Early Hand | 2 |  | Set the Blade is ready 1 s sooner per point. |
| 3 | 1 | Both Edges | 3 |  | A parry takes 2% more off the blow per point. |
| 3 | 2 | Never Quite Still | 2 |  | He walks 3% faster per point. |
| 4 | 0 | After You | 2 |  | Allow Me is ready 3 s sooner per point. |
| 4 | 1 | Good Manners | 2 |  | Thank You is ready 1.5 s sooner per point. |
| 4 | 2 | Everyone Gets a Turn | 1 |  | Teaches One at a Time. |
| 4 | 3 | Wet Cloak | 2 | Heavy Lining | Cloak Over the Arm is ready 4 s sooner per point. |
| 5 | 0 | Not Today | 3 |  | Below 35% health, 4% more chance to parry per point. |
| 5 | 2 | Tidy Footwork | 3 |  | Clear Head is ready 6 s sooner per point. |
| 5 | 3 | No Hard Feelings | 2 |  | A blow turned by Set the Blade gives back 1% of his health per point. |
| 6 | 1 | Second Opinion | 3 |  | 1% less of all damage per point while In Your Place. |
| 6 | 2 | Remembers Faces | 2 |  | What he has read stays 1 step high per point after an avoided blow. |
| 6 | 3 | Points Out the Flaw | 2 |  | Exposed is worth another 0.5% per step and point. |
| 7 | 1 | Name on the Contract | 1 | Second Opinion | Teaches Paid in Full. |

### Bindweed (mends)
*"Everything you do to them comes up somewhere else. Decide where, and keep your hands dirty."* He plants cuttings on friends before the blow, and what he does to the enemy heals whoever carries one.

- **Feeding:** what the green attacks (Quickthorn, Runner, Windfall, The Whole Hedge) **and Plain Thrust** do, after armor and luck, goes to everybody who carries a cutting. One carrier gets 110% of it, two get 65% each, three 45% each. On himself a cutting only ever gives 35%.
- **What changes from the mage's version:** he is no caster any more. Quickthorn is two cuts and not a thorn that flies, Runner is planted by hand, and Nerve takes the place of Mana. When Nerve runs out, Plain Thrust gives it back and heals meanwhile. A healer who stands in the front row is something nobody has here.
- **Brewing:** the same knowledge as Nightcap's, in another measure. Every few cuts he catches a **Drop**, up to three. They keep until they are used, also from one fight to the next. Drops pay for three heals that go straight to a friend and need no enemy: Small Measure, Poultice, Kill or Cure.
- **Why Drops and not Nerve:** so that the blades stay his real work. On paper brewing comes to about a sixth of what he heals on one friend (12 to 17%, by which of the three he uses). It is for the one who is about to fall, and for the moments when there is nothing to hit. If it could be done all day, he would be a Hearthkeeper with dirty hands.
- **The price of standing close:** he is where the danger is. When he has to run out of a shape on the ground, his healing gets thin: Runner goes on, and the Drops he has saved work from afar.
- He may not mend while In Your Place: in the stance nothing feeds. Otherwise he would be tank and healer in one.
- **Bad at:** a long stretch with nothing to hit. Three Drops help him over some ten seconds, and then he is empty. No phase of a boss should be longer than about 12 s without a target while the party is being hurt.

| Level | Ability | Price, rest | What it does |
|---|---|---|---|
| 5 | **Graft** | 10 Nerve, no rest | On a friend within 26 m, or on oneself, at once. For 60 s this person carries a cutting. One at a time to begin with; a new one takes the place of the oldest. It heals nothing by itself. |
| 5 | **Quickthorn** | 8 Nerve, no rest | Both blades, one after the other, within 3 m: base 8, coeff 1.05 in all, nature. Feeds. Gives a Drop, at most one every 4 s. |
| 15 | **Runner** | 12 Nerve, no rest | Within 3 m, at once. Something thin goes up the leg and stays there when he has moved on: damage every 1.5 s for 12 s (base 1.5, coeff 0.20). Every tick feeds. One on each enemy, on as many as one likes. |
| 15 | **Small Measure** | 1 Drop, no rest | Brewed. At once, on a friend within 26 m or on himself: heals base 8, coeff 0.60. |
| 20 | **Poultice** | 2 Drops, 6 s | Brewed. At once, on a friend within 26 m: heals base 10, coeff 0.60, and as much again over 9 s. |
| 25 | **Windfall** | 20 Nerve, 20 s | All that Runner still had to do to the target comes at once, and feeds at once. The big heal out of the blades, and it is paid for: the vine is gone. |
| 25 | **Kill or Cure** | 3 Drops, 20 s | Brewed. The same thing Nightcap puts on his knife, in another measure. A friend within 26 m gets back base 30, coeff 1.80 at once, and loses a fifth of that again over the next 6 s. It cannot kill him. |
| 40 | **The Whole Hedge** | 40 Nerve, 90 s | For 10 s a hedge stands round the target, 6 m. Whoever is in it takes damage every second (base 3, coeff 0.25) and walks at half speed, and what it does feeds everybody in the party within 30 m, cutting or not. |

| Row | Col | Talent | Points | Needs | What it does |
|---|---|---|---|---|---|
| 0 | 0 | Good Muck | 5 |  | Cuttings give 3% more per point. |
| 0 | 1 | Taking Cuttings | 1 |  | Teaches Graft and Quickthorn. |
| 0 | 2 | Green Fingers | 5 |  | Green attacks do 2% more damage per point. |
| 1 | 0 | Down to the Clay | 3 |  | Whoever carries a cutting takes 1% less damage per point. |
| 1 | 1 | Second Cutting | 1 | Taking Cuttings | Two people may carry a cutting. |
| 1 | 2 | Sharp in Spring | 3 | Green Fingers | Quickthorn costs 1 less Nerve per point. |
| 1 | 3 | Strong Tea | 3 |  | What he brews heals 4% more per point. |
| 2 | 0 | Self-Seeding | 2 |  | A critical Quickthorn has a 25 / 50% chance to leave a Runner behind, for nothing. |
| 2 | 1 | Steady Hand | 1 |  | Teaches Small Measure. |
| 2 | 2 | Up the Leg | 1 |  | Teaches Runner. |
| 2 | 3 | Rot Feeds Roots | 3 |  | Cuttings give 5% more per point to whoever is below 35% health. |
| 3 | 1 | Kitchen Remedies | 1 |  | Teaches Poultice. |
| 3 | 2 | Long Tendrils | 3 | Up the Leg | Runner lasts 1.5 s longer per point (one more tick). |
| 3 | 3 | In the Shade | 2 |  | What you do draws 8% less attention per point. |
| 4 | 0 | Thick Sap | 3 |  | Green attacks are 2% likelier to be critical per point. A critical one feeds by what it did. |
| 4 | 1 | Third Cutting | 1 |  | Three people may carry a cutting. |
| 4 | 2 | Shake the Tree | 1 | Long Tendrils | Teaches Windfall. |
| 4 | 3 | The Dose Makes It | 1 |  | Teaches Kill or Cure. |
| 5 | 0 | Hardy | 2 |  | You take 3% less damage per point while one of your Runners is on somebody. |
| 5 | 2 | Second Crop | 2 | Shake the Tree | Windfall is ready 3 s sooner per point. |
| 5 | 3 | Crowded Bed | 3 |  | Per point, Runner does 4% more for each further enemy that has one, up to three of them. |
| 6 | 0 | No Bare Earth | 3 |  | When somebody with a cutting falls below 35% health, there is a 33 / 66 / 100% chance that the next Poultice costs no Drops and is ready at once. Not more often than every 20 s. |
| 6 | 1 | Old Wood | 3 |  | 1% more Power per point. |
| 6 | 2 | It Comes Back Every Year | 2 | Second Crop | When somebody dies with a Runner on, there is a 50 / 100% chance that it goes over to the nearest enemy within 8 m with the time it had left. |
| 7 | 2 | Lay the Hedge | 1 | It Comes Back Every Year | Teaches The Whole Hedge. |

### Nightcap (hurts)
*"He had it with his supper. The knife is only so he knows."* Backstabs and poison, and the talents decide which of the two he leans on.

- **Everybody in this tree has both.** Plain Thrust leaves a Dose and gives Nerve. Nerve then goes into Small of the Back, which only works from behind, or into Drink Up, which works from anywhere. There is never enough for all of both.
- **The knife side** (the left two columns): stabs that hit harder and are critical more often, Feint, Your Own Shadow. Quick, best on one enemy, and he has to keep getting behind it.
- **The bottle side** (the right two columns): more Doses, stronger Doses, Drink Up more often, The Other Bottle, Top Him Up. Steadier, does not care where he stands, slows and weakens.
- **How far one can lean:** at 50 there are 46 points. All of the knife side is 32 and leaves 14 for the bottles. All of the bottle side is 29 and leaves 17 for the knife side, of which the first talent and the way to the last one take 4. Last Orders is worth having for both.
- **A Dose does nothing by itself.** It lies there for 20 s, up to five in one enemy, until Drink Up wakes them all at once. No damage every second. A bottle man should do about two thirds of his damage with poison, a knife man about one third.
- That is on purpose. **The ranger's Briarfoot already has knives, a poison that bites every few seconds, and a dodge.** A poison tree of the usual kind would be the same tree twice. So this one is about filling somebody up and choosing the moment. A Dose should not carry the tag `poisoned`, or the two would feed on each other.
- **Alone the enemy always looks at him.** Whoever leans on the knife has Feint and Your Own Shadow for that. Whoever leans on the bottle does not mind. The easy way to level is the bottle, and a tank who turns the enemy is what the knife is waiting for.
- He is never invisible. Nothing in the game hides a player from an enemy, and he does not need it.

| Level | Ability | Price, rest | What it does |
|---|---|---|---|
| 5 | **Small of the Back** | 20 Nerve, 3 s | Only from behind. Both blades: base 8, coeff 1.10. |
| 5 | **Drink Up** | 20 Nerve, 10 s | Within 4 m, from any side. Wakes every Dose in the target: base 2, coeff 0.45 for each, nature. |
| 15 | **Feint** | 15 Nerve, 9 s | Knife side. The enemy looks the wrong way. For 3 s everything he does to it counts as from behind. |
| 15 | **The Other Bottle** | toggle | Bottle side. While it is on, each Dose makes the enemy walk 5% slower and do 1% less damage, and wakes for a third less. |
| 25 | **Your Own Shadow** | no price, 25 s | Knife side. Up to 15 m, and he stands behind it. The next Small of the Back costs nothing. |
| 25 | **Top Him Up** | no price, 25 s | Bottle side. Three Doses at once, within 4 m. |
| 40 | **Last Orders** | no price, 90 s | Both sides. For 10 s every side is behind, Drink Up rests only 3 s, and it leaves half of the Doses where they are. |

| Row | Col | Talent | Points | Needs | What it does |
|---|---|---|---|---|---|
| 0 | 0 | Sharpened Twice | 5 |  | 1% more chance to land a critical hit per point. |
| 0 | 1 | Knows Where It Hurts | 1 |  | Teaches Small of the Back and Drink Up. From now on Plain Thrust leaves a Dose. |
| 0 | 2 | Steeped Overnight | 5 |  | A woken Dose does 3% more damage per point. |
| 1 | 0 | Soft Soles | 2 |  | What he does draws 8% less attention per point while not In Your Place. |
| 1 | 1 | Third Rib | 3 | Knows Where It Hurts | Small of the Back does 4% more damage per point. |
| 1 | 2 | One for the Road | 3 | Steeped Overnight | A swing of the left hand has an 8% chance per point to leave a Dose. |
| 1 | 3 | Spare Flask | 3 |  | He can hold 5 more Nerve per point. |
| 2 | 1 | Look Over There | 1 | Third Rib | Teaches Feint. |
| 2 | 2 | Two Pockets | 1 | One for the Road | Teaches The Other Bottle. |
| 2 | 3 | Bitter at the Bottom | 2 | Spare Flask | Drink Up on five Doses does 6% more damage per point. |
| 3 | 0 | Good Steel | 3 |  | Critical hits do 5% more per point. |
| 3 | 1 | Told You Twice | 2 | Look Over There | Feint is ready 1 s sooner per point. |
| 4 | 0 | Between Two Buttons | 3 | Good Steel | Small of the Back is 4% likelier to be critical per point. |
| 4 | 1 | Not Where You Left Him | 1 | Told You Twice | Teaches Your Own Shadow. |
| 4 | 2 | On the House | 1 | Two Pockets | Teaches Top Him Up. |
| 4 | 3 | Heavy Eyelids | 3 |  | Whoever has drunk three Doses or more walks 10% slower per point for 5 s. |
| 5 | 0 | Early Night | 3 |  | 3% more damage per point to anything below 30% health. |
| 5 | 1 | Nobody Heard | 2 | Not Where You Left Him | Your Own Shadow is ready 3 s sooner per point. |
| 5 | 2 | Same Again | 3 | On the House | Drink Up is ready 0.7 s sooner per point. |
| 5 | 3 | Works Alone | 3 |  | An Answer has a 33% chance per point to leave a Dose. Not more often than every 4 s. |
| 6 | 0 | Cold Hands | 3 |  | 1% more Power per point. |
| 6 | 1 | Pays His Tab | 2 |  | A kill gives 10 Nerve per point. |
| 6 | 2 | Left in the Glass | 2 |  | When somebody dies with Doses in him, up to 1 per point goes to the nearest enemy within 8 m. |
| 6 | 3 | Weak Stomach | 3 |  | Doses are 3% likelier to be critical per point when they wake. |
| 7 | 1 | Lights Out | 1 | Pays His Tab | Teaches Last Orders. |

## Numbers to begin with
**On paper, a small simulation, not the game.** Same row of blows, no buttons pressed. 1.00 is one whole blow against a warrior's health.

| Level 50 | Average harm per blow | Worst five in a row, in five minutes |
|---|---|---|
| Warrior, no talents | 0.69 | 3.6 |
| Bulwark, finished | 0.59 | 3.2 |
| Fencer, no talents | 0.73 | 5.0 |
| Stand-In, finished (20% dodge, 35% parry) | 0.61 | 4.6 |

The tank takes a little more than a finished Bulwark on average, and his worst moments are about 40% worse. Speed, Exposed and Allow Me are what he has for it, and about 20% more damage than a Bulwark.

- **Bindweed:** the aim was some seven tenths of what a Hearthkeeper mends on one friend (a Hearthkeeper mends 715 a second at 50, measured in the talent lab), and nearly as much in all when it goes to three. That was reckoned from the mage's damage. It has to be reckoned again for a knife, and the shares (110, 65, 45) are the one place to turn.
- **Nightcap:** not reckoned at all. The test asks for within 12% of the other damage trees at 50. The two leanings should be within 5% of each other when both are played well. If one is clearly better, there is no choice.

Assumed: health 124 + 22 a level, armor 17 + 4.

## Alone
Stand-In is steady against one and dislikes casters. Bindweed is slow and hard to wear down. Nightcap is quick, and in trouble when there are three.

## In a group
- **Everybody in the front row:** a party with several of him stands in one place, and one cone hits them all. Whoever leads has to think of it.
- **Three players:** he can be any one of them. Two of him, a Stand-In and a Bindweed, with anybody else is a whole party. That is good for people who cannot find a warrior or a mage.
- **Five players:** a Nightcap with the knife wants a tank who turns the enemy and holds it still. A Stand-In with a Nightcap behind the same enemy is the picture of the class.
- **Changing trees** is how he changes roles, as with everybody. He never has two at once.

## What nobody else does
| | Has it now | Hedgeknife |
|---|---|---|
| Tank | Bulwark takes less of each blow | takes fewer blows |
| Healer | Hearthkeeper stands back and looks at the party | stands in front and looks at the enemy |
| Up close, hurting | Briarfoot: traps, and poison that bites | stabs from behind, and poison that waits |
| Where one stands | matters for walking out of things | matters all the time |

## I need from the engine
1. **A fourth class.** GUEST.md says what that means. Everything below is small beside it.
2. **In front and behind**: which half of a body a blow comes from. Parry and Small of the Back both hang on it. The server knows which way everybody faces.
3. **Parry**, next to block in `damage.ts`, with its own trigger and its own word over the head, and a base chance to dodge and parry for a class.
4. **Reading**: a counter that ordinary blows raise and an avoided one clears.
5. **Set the Blade against a warned blow** aimed at a person, never against shapes on the ground.
6. **Feeding chosen people**: `kindle` gives to whoever is hurt most. Wanted: to whoever carries an aura of his, from ticks and fields as well, and at most so many of that aura at once.
   **Drops** are a second small counter beside Nerve, and have to be seen.
7. **Allow Me**: a blow that changes its target on the way. A ward on the friend would do instead.
8. **A left hand that swings.** Today only the weapon in the right hand does. The Parrying Blade carries numbers and nothing else. Daggers and swords would have to be allowed in the left hand as well.
9. **Leather for a second class.** It is made only for the ranger now, and the Parrying Blade only for warriors who want to hurt. Three roles in one kind of leather also want different stats on it.
10. **Marks on the party frames** for who carries a cutting.
11. **Bots** who turn to face, who walk round to the back, and who look at the enemy while mending.

**In what order:** in front and behind, with parry, on a warrior in the sandbox. Then Doses on a ranger's Long Knife. Then feeding on a warrior's plain swing. Each can be tried alone and thrown away, before anybody touches 160 files.

## Unsure
- **Whether one class should be able to do all three.** No class does now. If everybody then plays a Hedgeknife, that is the reason. Each tree should be a little worse at its trade than the specialist and pay for it with something else.
- Whether ordinary blows in dungeons are big enough for an avoiding tank to matter. They are small on purpose (`docs/danger.md`).
- Whether 14 abilities before the trees are too many for one bar.
- **Whether a healer can live in the front row.** Ranged people have it easier in most rooms. If he falls too often, the 35% he gives himself is the first thing to raise.
- An enemy turns to whoever it aims at (`ai/abilities.ts`), so being behind it is never safe for long. If bosses do it every few seconds, the knife side cannot be played as it stands. Somebody has to count it in the dungeons first.
- Whether Kill or Cure is a good joke or a nuisance. A healer who sees somebody lose health after a heal may take it for an attack. It needs its own colour.
- Whether 4 Nerve a second is right for all three. The healer needs it steady, and the tank would rather earn it.

## What was left out
The Fencer had two damage trees of his own, First Blood and Crowded Room. Nightcap takes the place of both. Feint comes from First Blood.
