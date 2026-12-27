# Words one can follow

An addition to "The voice" in `content.md`, from a reading of every line in the game. The voice stays what it is: dry, short, a little grim. This is about the other half: whether somebody who reads a line for the first time, standing in the rain with a wolf behind him, knows what it means. One question decides: **would you have to explain it?** Then change it. A line that is only not to your taste stays.

## What goes wrong, most often first

1. **Nobody knows who "he" is.** A quest is read cold, days after the last one. The first time in a text the thing has its name: not "It never goes up, that's the thing" but "The lake never goes up, that's the thing."
2. **A number without its noun.** "I've got five. The oldest can walk on gravel." Five what? "I've got five children."
3. **It never asks.** What the goal counts is in the speech: "I got as far as the chapel, and I sat down. Put that beacon out?" A story that ends without a request leaves the player guessing.
4. **Speech and goal disagree.** Same number, same thing, same deed. Whoever has put out eight lights is not thanked for ten.
5. **A warning that says nothing.** "Dig round it. Don't pull" is one. A riddle about hats is not: "If one takes its hat off, duck."
6. **The speaker knows too much.** He knows what he was told and what he could see from where he stands. "You said so" needs a place where the player did say so. After every change to `after`, read the quest as somebody who has skipped what came before.
7. **The door that is not there.** Nobody shuts a door in the middle of the square, and nobody has just come through one at a market stall. Look where the person stands.
8. **The wrong way.** Compass words come from the map that is laid, never from memory, a place's name or the plan. `npx tsx scripts/realm/bearings.ts [region]` asks the map. When land moves, ask it again.
9. **The answer quotes what nobody was shown.** A find and what is said about it are written together.
10. **Ages, years and names drift.** Keep them for each country in one place (`NOTES.md`) and hold later lines against it. Somebody who was nine when it happened, twenty-six years ago, has not stood on that wall for thirty.

## What must not go wrong while mending

The cure is a noun, not an explanation. Most lines want one word more and keep their joke:

| was | is | |
|---|---|---|
| But you can't be owed Mrs Pettifer. | But you can't be owed Mrs Pettifer next door. | two words, and one knows who she is |
| It was oak. Four inches. | The door was oak. Four inches. | one word |
| They'd been told to put up their hands. | My pupils had been told to put up their hands. | at a school for lightning; what hurts stays where it was |

And some are left as they are, because the odd thing in them is the point: "You'll see why. Or you won't, and that's why."

## Before it goes in

- Read a chain in its order, aloud, one quest at a time, as somebody who has forgotten the last one.
- For every line: who says it, where does he stand, what does he know, what does he want?
- A noun makes a line longer. A text has at most 44 words and 640 characters, a `done` 46 words, `calls` 9 to 94 characters, and what a country offers stays under 38 words in the mean (`realm.test.ts`). So something else goes.
