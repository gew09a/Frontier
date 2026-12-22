# Frontier

A small online world in the browser: tab-target combat, three classes, nine places that grow or fall.
Players build towns. An enemy faction spreads strongholds and lays siege to them.
An AI dungeon master plans what the enemy does next, and a person approves it before it happens.

## What you need

- Windows 10 or 11, a recent Chrome or Edge, and a real graphics card.
- [Node.js](https://nodejs.org) 22.12 or newer. The LTS installer is right.
- A database. Pick one:
  - **Nothing to install:** the game downloads its own PostgreSQL into the project folder, once.
  - **Docker Desktop**, if you have it anyway.

Put the project on a local drive, for example `C:\dev\frontier`. Not in OneDrive.

## Start

Open a terminal in the project folder. Once:

```
npm install
```

Then, every time, one of these two:

```
npm run dev:embedded
npm run dev
```

The first uses the built-in database. The second uses Docker, which has to be running.

After a few seconds you see two links. The first start takes longer.

- **The game:** http://127.0.0.1:5173/
- **The game master dashboard:** a link with a key in it. The key is new at every start.

Nothing opens by itself. Hold Ctrl and click a link, or copy it.
Create an account, make a character, and you stand in Dawnhold. The account exists only on your computer.
Ctrl+C in the terminal stops everything. If Windows asks "Terminate batch job (Y/N)?", either answer is fine.

Something wrong? This looks at everything and says what to do:

```
npm run doctor
```

### PowerShell says "running scripts is disabled on this system"

That is a Windows setting about `npm`, not about the game. Use the Command Prompt (`cmd`) instead, or type `npm.cmd` where this page says `npm`.

## Controls

| Key | What it does |
|---|---|
| W A S D | Move (Q and E also step sideways) |
| Space | Jump |
| Right mouse button, held | Turn the camera and yourself |
| Left mouse button, held | Look around |
| Both mouse buttons | Run forward |
| Mouse wheel | Zoom |
| Arrow keys | Turn the camera |
| Tab, Shift+Tab | Next and previous enemy |
| Left click | Target. Right click: target and attack |
| 1 to 6 | Abilities. With Shift: on yourself |
| T | Auto-attack on and off |
| F | Talk, loot, use, open the storehouse. F1: target yourself |
| C, B, M | Character, bag, map |
| Enter | Chat |
| R | Rise again after death |
| Esc | Stop casting, drop the target, close a window, open settings |
| F3 | Numbers: frame rate, ping, corrections, where you are |

You can change most keys in the settings (Esc).

## Only the combat

```
npm run sandbox
npm run sandbox -- --latency=120
```

A training ground with every kind of enemy. No account, no database, nothing is saved.
The second line adds 120 ms of delay, to feel how the game plays on a bad connection.

In the full game, the waystone in Dawnhold takes you to the same ground. The storehouse in any settlement is your bank: 48 places, the same ones everywhere.

## The dungeon master

It looks at the world and proposes what the enemy does next. **Nothing happens until you approve it.** By itself the enemy only gathers strength. It never builds or attacks a town without your yes.

1. Open the dashboard link that `npm run dev` prints.
2. In **Inbox**, press **Ask the DM now**.
3. Read the proposal. The map and the list show what would change, worked out on a copy of the world.
4. Choose:
   - **Approve**, then **Approve and apply**. It happens at once.
   - **Edit** changes, adds or removes actions first. **Save** keeps your version, still waiting.
   - **Reject**. Nothing changes.

If the world has moved on and an action no longer fits, the dashboard says so and will not apply it.
**History** shows what came of earlier proposals. **Audit log** lists everything done here.
**Telemetry** shows exactly what the DM was told: numbers and places, no accounts, no chat.

The DM reads the notes you write when you approve or reject. Use that to steer it, and leave player names out.

### With a real model

Without a key, a built-in dungeon master with fixed rules answers. It is free and works offline.

For a live OpenAI model, copy `.env.example` to `.env`, and in it set:

```
OPENAI_API_KEY=your key
```

Start the game again. The dashboard then shows the model by name.

- **When it calls:** only when somebody presses **Ask the DM now**, or by schedule. The schedule is off in development. Set `DM_EVERY_DAYS=7` for one proposal every 7 game days.
- **What it costs:** one request for each proposal, two if the first answer was malformed. When OpenAI has trouble, a request is repeated up to twice. OpenAI lists the default model, `gpt-6.3-astra`, at $8 per million tokens in and $40 out ([price list](https://developers.openai.com/api/docs/models), December 2026). We send about 4,000 tokens and allow at most 16,000 back. So an answer costs less than $0.70, usually much less.
- The key stays on the server. It is not logged and not sent to the browser.
- Models are retired often. If the dashboard says the model is unknown, set `OPENAI_MODEL` in `.env`.

**This has never run against the real OpenAI service.** It was tested against a stand-in that checks the format. Try it once before you rely on it.

## Time and sieges by hand

In the dashboard, tab **World**, section **Direct controls**. These act at once, without the DM and without a second opinion.

- **Game days per real hour.** Development runs at 1, so a siege of 7 game days takes 7 hours. With 60 it takes 7 minutes. **Back to normal** undoes it.
- **Skip ahead** jumps up to 30 days. Everything that would have happened then happens now. It cannot be undone.
- **Declare a siege** on a town. It needs a settlement with a stronghold close enough: two roads for an Outpost, three for a Keep or Citadel. In a new world that is every place on the player side except Dawnhold, once it has grown into a village. The console (below) can send an army anywhere.
- For a running siege: **Set the meter** (-100 the town falls, +100 the siege breaks), **Set the day** (the week has seven), **End: players win**, **End: the town falls**.

To set the speed at the start instead, put `GAME_DAYS_PER_REAL_HOUR=60` into `.env`.

## Shortcuts for trying things

They work with `npm run dev` and `npm run sandbox`, never in production.

**Scenes.** Add one to the address, then log in:

| Address | What you get |
|---|---|
| `http://127.0.0.1:5173/?scene=combat_sandbox` | The training ground |
| `http://127.0.0.1:5173/?scene=player_town` | Dawnhold as a Town |
| `http://127.0.0.1:5173/?scene=frontier_skirmish` | A raider camp on the road |
| `http://127.0.0.1:5173/?scene=ai_stronghold` | The gate of an enemy stronghold |
| `http://127.0.0.1:5173/?scene=active_siege` | Dawnhold in the middle of an assault |

**Console.** Press F12 in the game, open **Console**, and type. The browser may first ask you to type `allow pasting`.

```js
__GAME_DEBUG__.scene('active_siege')
__GAME_DEBUG__.dev({ k: 'resetZone' })
__GAME_DEBUG__.dev({ k: 'god', on: true })
__GAME_DEBUG__.dev({ k: 'level', level: 20 })
__GAME_DEBUG__.dev({ k: 'heal' })
__GAME_DEBUG__.dev({ k: 'giveItem', base: 'sword', ilvl: 20 })
__GAME_DEBUG__.dev({ k: 'teleport', x: 0, z: 200 })
__GAME_DEBUG__.dev({ k: 'setNode', node: 'stonewake', tier: 3 })
__GAME_DEBUG__.dev({ k: 'setNode', node: 'ashen_ford', stronghold: 2 })
__GAME_DEBUG__.dev({ k: 'addNodeXp', node: 'dawnhold', amount: 500 })
__GAME_DEBUG__.dev({ k: 'siegeDeclare', node: 'dawnhold', intensity: 2 })
__GAME_DEBUG__.dev({ k: 'siegeSet', node: 'dawnhold', day: 5.6, meter: -60 })
__GAME_DEBUG__.dev({ k: 'siegeEnd', node: 'dawnhold', outcome: 'victory' })
__GAME_DEBUG__.dev({ k: 'advanceDays', days: 1 })
__GAME_DEBUG__.dev({ k: 'clock', scale: 1 })
```

- Places: `dawnhold`, `millbrook`, `amberfield`, `stonewake`, `highmoor`, `ashen_ford`, `broken_spire`, `grimwatch`, `cinder_throne`.
- Items: `sword`, `staff`, `bow`, `plate`, `robe`, `leather`, `charm`, `ember`.
- From day 5.5 of a siege, its boss appears.
- `clock` sets the game days per real hour. 1 is normal.
- `resetZone` brings the enemies back and undoes what a scene did to the map. It does not undo `setNode`.

These change the saved world. For a fresh one, see "Start over" below.

## Change the balance

Numbers live in `packages/shared/src`. Save a file, then stop and start `npm run dev`.
Then run `npm test`: many of these numbers have tests that say when a fight or a siege gets out of hand.

| You want to change | File |
|---|---|
| Damage, costs, cooldowns, range of abilities | `data/abilities.ts` |
| Buffs, bleeds, slows | `data/auras.ts` |
| Health and resources of the classes | `data/classes.ts` |
| Enemies: health, damage, sight, attacks | `data/enemies.ts` |
| Items, rarities, how often what drops | `data/items.ts` |
| Experience for each level, criticals, armour | `combat.ts` |
| Growth of towns and strongholds, the map | `data/nodes.ts` |
| Quests and their rewards | `data/quests.ts` |
| Sieges: stages, pressure, boss, rewards | `data/siege.ts` |
| Swift, burning, armoured, frenzied enemies | `data/affixes.ts` |
| What the DM may do, and how often | `dm.ts` (`GUARDRAILS`) |
| Running speed, jump, global cooldown | `constants.ts` |

What the DM is told to aim for is in `packages/server/src/dm/prompt.ts`.

## Start over

Stop the game first.

```
npm run db:reset -- --embedded
npm run db:reset
```

The first deletes the built-in database, the second the one in Docker. Both ask before they delete. Accounts, characters and the world are gone after that.

## When it does not work

`npm run doctor` finds most of these by itself.

| You see | Do this |
|---|---|
| Port 8787 or 5173 is already in use | The game is probably open in another window. Or use the command in the message, which names free ports. |
| Windows has reserved the port | Hyper-V, WSL or Docker did that. Use the command in the message. |
| Docker is installed, but it is not running | Start Docker Desktop and wait until it is ready. Or `npm run dev:embedded`. |
| Port 5432 is already in use | Another PostgreSQL is running. Set `POSTGRES_PORT=5433` in `.env`. |
| The Microsoft Visual C++ runtime is missing | Install [vc_redist.x64.exe](https://aka.ms/vs/17/release/vc_redist.x64.exe) from Microsoft, then try again. |
| Packages are not installed, or made on another system | Delete the folder `node_modules` if there is one, then `npm install`. |
| Settings in `.env` have no effect | The file may be called `.env.txt`, or be saved as UTF-16. The doctor says which. |
| "The world does not open" | The message says where it stopped and why, if known. Reload once. If it comes back, the browser console (F12) has the details. |
| The game is slow or the picture is coarse | Check that the browser uses the graphics card: type `chrome://gpu` in the address bar. Settings (Esc) has a quality switch. |
| "The server cannot save right now" | The database is gone. Bring it back within a minute, or the server stops by itself. |

## Tests

They need a database. The game itself may stay open.

```
npm run db:up -- --embedded
npx playwright install chromium
npm run verify
```

`npm run db:up` without the option uses Docker. The second line downloads a test browser, once.
`npm run verify` runs everything and prints one table at the end. Plan for an hour, and leave the computer alone meanwhile: some tests measure time.

| Part | What it proves |
|---|---|
| Typecheck | The code fits together |
| Unit, server and persistence tests | Rules, balance, protocol, saving, the DM and its guardrails |
| Restart | The server is killed in the worst moments. What was saved is complete |
| Load test | Many players at once, and how long the server needs for a tick |
| Production build and smoke | The built game runs without dev commands and with strict settings |
| Browser M1 to M7 | A real browser plays: movement, fights, accounts, map, siege, dashboard, lost connections |

Smaller pieces:

```
npm run typecheck
npm test
npm run bots
npm run verify -- --list
```

`npm test` runs all tests that need no browser. `npm run bots` is the load test: 30 players for 4 minutes (`-- --bots=60 --minutes=10` for more). `--list` shows every part and the command that runs it alone. `npm run verify:m1` to `verify:m6` are the checks from each step of development; `verify` contains nearly all of them.

## Run it for real

```
npm run build
npm run db:migrate
npm start
```

One server on port 8787 then serves everything: http://127.0.0.1:8787/. Set these in `.env` first:

- `DATABASE_URL`: a PostgreSQL 16 of your own. Production never starts one.
- `ADMIN_TOKEN`: at least 24 characters, or there is no dashboard. It is then at `/admin.html`.

In production one game day is one real day, and the DM proposes something every 7 days. **With an OpenAI key that means paid requests nobody asked for.** `DM_EVERY_DAYS=0` turns it off.

Before you let strangers in, put a web server with HTTPS in front, and set `TRUST_PROXY=1`. The game itself speaks plain HTTP.

All settings are explained in `.env.example`.

## Where things are

```
packages/shared   Rules and numbers, used by both sides
packages/server   The game server: simulation, world, database, dungeon master, admin API
packages/client   The browser: graphics, sound, input, interface, dashboard
scripts           Everything behind `npm run ...`
tests             Persistence, restart, production and browser tests, bots
```

`SPEC.md` says what the game is meant to be. `AGENTS.md` has the rules for changing it. `STATUS.md` says what is done.

## Known limits

- **Hardly seen on Windows.** It was built and tested on Linux. On Windows 11 the installation and the start of `npm run sandbox` are known to work; everything else was only read with Windows in mind.
- The Docker container was never started by us either. The tests ran against PostgreSQL 16 without Docker, and against the built-in one.
- No test had a graphics card or a loudspeaker. How it feels at 60 frames or more, and how it sounds, is for you to judge.
- The world stands still while the server is off.
- There is no password reset.
- Everyone who has the admin key is the same "admin" in the audit log.
