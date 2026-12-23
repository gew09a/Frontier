# The war: holds, supply, marches

The Host has the Aldermark: 182 holds, all in its hands on the first day. Any of them can be taken; it comes back for every one, and how soon and how strong depends on what else has been taken. The plan is docs/WAR.md, the places are docs of the streams host and tales.

## Trying it out (for the README)

With dev commands on, in the chat (Enter), one after the other:

| Type | What happens |
|---|---|
| `/hold goto Pennygate` | You stand on the road before a toll gate in Hollowdown. `/hold goto` alone goes to the nearest hold |
| fight, or `/hold captain` | Kills in and around it weaken it, the board over your head counts. The captain has to fall; `/hold captain` sees to both |
| **F** at the fire | Five seconds without being hit, and it is free: prisoners go home, locals with pikes, another banner, coins and experience |
| **M** | Every hold with who has it, and beside the map the country: how tight the grip is, who is on the march. Point at a hold to see what feeds it |
| `/hold march Pennygate` | A war party sets out for it. The red flag on the map is where they are: go there and walk beside them, or wait at the gate |
| `/hold lose Pennygate`, `/hold free Fort Ledger` | It changes hands at once |
| `/hold strength 3`, `/hold list hollowdown` | How many stand in it (0 to 3); all holds of a country |

By the rules a toll gate is wanted back after about an hour, a fort after two, a stronghold after two days.

## How it plays

* **Taking one:** kills count toward it (`HOLD_RULES[kind].need`), elites and the captain twice. From 60 % on, and with the captain down, the fire can be put out. Left alone for three minutes they rally. Guards are back after 9 minutes, a captain after 20.
* **Supply:** the Kiln feeds the strongholds, they feed forts, those feed the rest (`feeds`, `fedBy`). A party sets out from the next hold up the chain that is still theirs. Every link that is cut makes it later and weaker. A hold of theirs that is cut off starves down to strength 1; one that is fed grows back.
* **Marches:** a party walks the real way at 2.4 m/s, down from the Kiln that is more than an hour. Somebody near sees them; they storm the fire and have the place after about a minute there. Two farmers with crossbows slow them down, a player decides it. With nobody near it is settled by numbers (`oddsOfLosing`).
* **On the roads:** some 310 patrols and wagons between holds, as long as both ends are the Host's. A beaten patrol is replaced after 20 minutes. A wagon without its escort has a pay chest in it, and what it does not bring is missed.
* **Strongholds:** with all of a country's strongholds free, half its patrols are gone, and the crier tells everybody.
* **Settlements:** nothing begins at a founding site while the Host has its camp there. Freeing a hold counts a lot for the settlement in whose country it lies. Where a settlement stands on a hold, the hold is no more. No charters within 170 m of a hold of theirs.

## Where things are

* `shared/src/war`: `defs` (the list; ids are for quests and saves, do not reuse them), `rules` (kinds, taking, grip, prices), `supply` (who comes when, with how many), `built` (colliders). `layouts` and `people` belong to host.
* `server/src/world/war`: `war.ts` is the only place that changes an owner (`freeHold`, `loseHold`), `run.ts` the zone system, `life.ts` walls and people, `columns.ts` everybody on the road, `hands.ts` what F does, `goals.ts` quests, `ways.ts` + `shared/assets/war/ways.json` the ways.
* Client: `game/holdGround.ts` (the same walls as the server, and what host's feed draws from), `state.war`, `ui/map/land/holds.ts`, `ui/windows/war.ts` and `warSign.ts`, `ui/icons/war.ts`.
* Saving: migration 014, `db/war.ts`, in the same write-behind as the map (`WorldStore.saveWar`). Only holds something has happened to have a row. The clock is the world's: it stands still while no server runs.
* For others: `holdOwner(zone, id)`, `HOLDS`, `holdsAt(cx, cz)`, `holdOn(x, z, more)`; goals `{ t: 'hold', id, label }` and `{ t: 'enter', area | hold, label }`.

## When something changes

* Holds moved, hubs added, gates turned, the land changed: `npx tsx scripts/war/ways.ts` (a minute or two), commit the JSON. `packages/server/test/warWays.test.ts` says when it is due.
* `npx tsx scripts/war/map.ts out.png [region | hold | x,z] [metres]` draws them. `scripts/war/place.ts` is how the spots were found.
* What it costs: `packages/server/test/war.test.ts`, last test.

## Not done

* Four holds cannot be reached by an army on foot (Tied Down, Rib Camp, The Jawgate, Shifting Tents): parties for them are only numbers.
* Nobody rides, nobody besieges: a party that arrives storms the fire and nothing else.
