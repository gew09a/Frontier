# Where this is going (the owner's words, 2026-12-23)

> "The world is stagnant because it was designed and has to be. Now with the advent of AI able to create and modify worlds at such incredible speeds, I want to build what comes next, which is a constantly changing dynamic world."

Players shape the land with their settlements. A director watches how the game is doing and answers: events, quests, invasions, now and then a cataclysm that remakes a country. His example: after three months the largest guild is too strong to be challenged and everybody is bored, so an invasion hits it; the server unites, beats the general, and the guild may break over the lost taxes.

**Not now.** "I care more, right now, about the initial look/feel/gameplay, I just want you to be aware of what I want so you don't put yourself into a corner." So this page is a list of corners to stay out of.

## Rules that keep the way open
1. **Everything in the world is data**: countries, people, quests, holds, finds, enemies. Nothing about a single place in engine code. What is written by hand today is what a director fills in tomorrow.
2. **Content passes the same gate, whoever wrote it**: `check.ts`, `bake.ts --check`, scripted players who finish every quest. No quest goes live that nobody could finish.
3. **Ids are for ever.** Saves and the memory of the world hang on them. What is gone leaves its id behind.
4. **The world remembers.** Whoever took, lost, founded or burnt something is written down with the day (holds, settlements, sieges). People talk about it later.
5. **One place changes an owner** (`freeHold`, `loseHold`, the acts of a settlement). Rules, players, the game master and one day the director go through the same door, with the same checks.
6. **A country can be replaced.** Its folder, its plan and its patch of land stand alone; nothing outside may rely on what is inside except by id. The land itself is one frozen file today (`land.bin`): the first thing to change for a cataclysm.
7. **What people do is counted** by country and kind, without names.
8. **The director picks the pressure, never the outcome**, and the world always has a reason of its own for it. Winning is not to look punished.
9. **Approval as in the brief**: nothing the AI proposes touches the live world before a person has agreed. He has been asked whether small things may go without; no answer yet, so it stands. No live code generation.

## What is missing for his example
Eyes on the continent for the dungeon master (it only sees the old map of nine places); invasions that burn settlements; guilds with land and taxes; a simulation of rival guilds to find out whether the director does any good; quests switched on without a restart; countries that can be exchanged.
