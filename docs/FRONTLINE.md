# The second world: The Crossing

A war for a land, node by node. The design is the owner's (his page of 28 December); this page says how it is built. Working title of the mode "The Crossing", of its land "The Far Shore"; in the code it is `frontline`.

## The frame, and why

**The second world is the same program once more, in a process of its own, with other data.** `WORLD=frontline` makes a server play it; without it a server plays the Aldermark, as ever.

Measured on 28 December (sources through tsx, no players): the Aldermark's server holds 797 MB and listens after 10 s; the second one 248 MB and 6.5 s. Both worlds in one process were not chosen, because nearly every table of the old one (countries, holds, finds, caves, craft nodes, plans of towns) is laid out while its modules are loaded, once per process, and one hundred places ask them without saying for which land. Two processes leave that alone, and neither world can bring the other down.

| | where |
|---|---|
| Which world this process, page or helper thread plays | `shared/src/which.ts` (`WORLD`, `AT_HOME`, `isHere`), said before the first module runs: by `WORLD=` on a server, by `index.html` for a page, by its name for a helper thread |
| What it is called, its countries, where one arrives | `shared/src/frontline/world.ts` |
| Its land | `shared/assets/frontline/land.{bin,json}`, the old format, made by `scripts/worldgen/frontline.py`; zone id `continent`, because the big land's code asks for that name |
| Nodes, ways, spots | `shared/src/frontline/plan.ts` |
| What stands there and never changes | `standing(id, make)` in `shared/src/frontline/install.ts` |
| What runs on the server | `server/src/world/frontline/parts.ts`: a line for each part (`settle`, `run`, `arrived`, `leave`) |
| Its light | `client/src/render/frontline/moods.ts` |

**One door.** The first server starts the second (`server/src/neighbour.ts`) when `SECOND_WORLD=1`, starts it again if it ends, and takes it along when it goes. It listens on this machine only; players reach it through the first, under `/frontline/api` and `/frontline/ws` (`http/neighbour.ts`). So one address, one port, one program to start.

| How the game is started | Second world |
|---|---|
| `npm run dev`, `npm run dev:embedded`, `npm run sandbox` | on; `-- --one-world` or `SECOND_WORLD=0` leaves it out |
| `npm start`, the Windows package | off, until `SECOND_WORLD=1` is set |

**One database, one account.** The second world has a schema of its own, `frontline`, with the same tables as `public`, brought up to date by the same migrations and by those in `migrations/frontline` (numbered from 501), so every query and every rule about saving holds there without a word changed. Accounts and logins are `public`'s (`db/worldSchema.ts` says how). Characters, their things, their place, friends and feedback are kept apart.

**On the page** the choice stands at the top of the start screen (`client/src/game/worlds.ts`). Another world means the page is loaded anew. The tab remembers its world and comes back to it after a reload or an update; the browser remembers the last one for the next visit. `?world=frontline` in the address wins over both.

## Trying it out

`npm run dev:embedded`, choose The Crossing, make a character. In the chat (dev commands): `/node list`, `/node goto n1` … `n8` (before its gate), `/node goto n0` (the camp), `/speed 3`, `/fly`, `/god on`, `/heal`.

A character begins at level 12 and stays there: strength comes from gear (`world/frontline/begin.ts`). Experience does nothing here.

## For now

- The enemy's places at the nodes follow the rules of the old war (`shared/src/frontline/holds.ts`, docs/holds.md): captains, fires to put out, patrols, war parties that come back. The war for nodes takes their place.
- Tales, finds, towns, holds and traders of the Aldermark are not there. Its enemies, items and trades are, as material.
