# Under water, under ground, and other peoples

The owner's words, 2026-12-25: "When it makes sense, I want to include swimming....and in one or more major zones, I want to include an entire underwater questing zone. I want to eventually include other races of NPCs and enemies, complete with somewhat themed areas, like cities in the elven style or dwarven style. I also want caves and underground areas that will need a camera system overhaul to keep it working properly."

Order: 1. diving, 2. caves and the camera (both now, side by side), 3. the underwater country, 4. peoples and their cities. What has to hold for each:

## 1. Diving (`tide`)
- Swimming on the surface exists (`movement.ts`, SWIMMING, currents, `world.water`), on the continent only. Diving is new: **one movement simulation for both sides**, as always; `my` in the command exists for flying and is used under water, too.
- **Keys:** forward goes where one looks, Space up, X down, as on the flying mount. Nobody dives by accident: from the surface it takes X, or looking down and swimming on. Letting go of everything one drifts up slowly, or hangs where one is; try both and take what feels better.
- **Breath** for about a minute, a bar only while one is under; then it hurts in steps one can escape from. Air can be had elsewhere than above: bubbles from the bed, a bell, an item, a blessing. The number and the ways are data.
- **Fighting works under water** as it does above: distances and sight in three dimensions, no fight number changes, no ability is forbidden without a reason one can read. Things thrown and shot fly in three dimensions already.
- **Whoever lives there moves there:** creatures that swim up and down, keep off the bed and the surface, notice, chase, give up and go home as those on land do. No path-finding round rocks is needed where the water is open; where it is not, they must not get stuck.
- **It has to look like under water:** colour and sight that fall with depth, light from above, the surface from beneath, plants that sway, bubbles, other sound. It costs nothing while one is dry. Swimming animations for every body a player can have, and for those who live there.
- What must not break: riding, jumping out onto banks, the flying mount, fishing the dead out (whoever dies on the bed gets a grave he can reach), the hedge "no correction above some centimetres" at 0 and 120 ms.
- Briarvale gets water one can swim in, too: Stillmere's lake is the first thing a new player sees of it.

## 2. Caves and the camera (`deep`)
- **The land is a height field: one height per spot.** A cave under it is a space of its own. Recommended: caves lie elsewhere in the same world and hang on their mouth by a **seam**: whoever walks through the passage of the mouth is moved, he and what he sees, by the same offset, in one step, without a cover, without a jump in picture, movement or speed. Everybody shares the cave, nobody loads. Enemies, companions, arrows on the compass, party, loot, the dead: each has to know about the seam (who chases somebody through it, how far away he is, where the arrow points). If something better turns up while building, say so before it is built.
- **Passages above and below each other** have to be possible in one cave: two spaces with a seam between, or storeys (`ZoneDef.storey`), whatever carries further.
- **The camera** is not mended but thought through once for closed spaces, with the outside left exactly as it is, because its feel is liked: it never looks out of the rock, it comes nearer without a jerk and goes back without pumping, round bends it slides along the wall, under a low ceiling it sinks behind the shoulder and widens the view, and when there is no room at all one's own body fades. The same rules serve houses, the Abbey and the Kiln. **It is measured:** a script walks through three test caves (a low crawl, a winding passage, a hall with a gallery) and counts pictures in which the lens is in rock, in which one does not see oneself, and the speed at which the lens moves.
- **It has to look like a cave:** not a corridor with a stone texture. Narrow and wide, up and down, water, roots near the surface, crystals, old workings; dark enough that light means something, bright enough to play.
- **The first real cave** is in Hollowdown (levels 8 to 14), with a reason to be there, people or beasts of its own, one or two quests and something at the end of it. No place is a circle, no cave is a tube. Then one small one in Briarvale.
- Rules for caves are written the way `docs/TOWNS.md` does it: from a few wishes to a whole cave, because there will be many.

## 3. The underwater country
- One of the sixteen countries' waters or a sea beside them, deep and wide enough for places of its own: a drowned town, forests of kelp, a wreck, a trench. Quests, hubs, enemies, an own story, and one does not look at the breath all the time: the country gives its guests a way to breathe.
- To be designed when one can dive and it feels right. The land's file is frozen; a deeper bed is a layer on top of it.

## 4. Peoples
- Each people is a set of data: bodies, faces, dress, names, way of speaking, beasts, crafts, and **a style of building for the rules of `docs/TOWNS.md`**, so that any of their towns can grow by itself. Proposal, not decided: elves in the Elderwood, dwarves in the Wyrmspine with halls under ground.
- Elves and dwarves belong to everybody; the ones of a certain game or film do not. Ours have their own story, dress, runes and roofs.
- Before anything is built the owner gets pictures of several directions to choose from.
