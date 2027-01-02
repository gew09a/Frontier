# Frontier

A small online world in the browser: tab-target combat, three classes, a starting zone with a town of its own, and beyond it nine places that grow or fall.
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
Create an account, make a character, and you stand in Larkwell, in the starting zone. The account exists only on your computer.
Characters from before the starting zone wake up where they were. The coach in Dawnhold takes them there.
Ctrl+C in the terminal stops everything. If Windows asks "Terminate batch job (Y/N)?", either answer is fine.

Something wrong? This looks at everything and says what to do:

```
npm run doctor
```

### PowerShell says "running scripts is disabled on this system"

That is a Windows setting about `npm`, not about the game. Use the Command Prompt (`cmd`) instead, or type `npm.cmd` where this page says `npm`.

## A version for a friend

```
npm run pack:friend
```

Makes `.pack/Frontier-Windows.zip`, about 90 MB: the whole game for a Windows computer on which nothing is installed.
Unpack it, double click "Play Frontier", and the game opens in the browser, with a world of its own on that computer.
None of your settings, accounts or characters are in it. A newer zip goes on with the characters of the older one.

- Too big for an email. Put it on OneDrive, Google Drive or the like and send the link.
- Windows warns about programs without a paid signature: "More info", then "Run anyway". The README.txt inside says so too.
- On the friend's computer everything listens on that computer only. This is not a way to play together.
- It can run beside your own copy: it uses other ports (8790, 54340) and keeps its world in `%LOCALAPPDATA%\Frontier`.

## Controls

| Key | What it does |
|---|---|
| W A S D, or the arrow keys | Move (Q and E also step sideways) |
| Space | Jump; in the water up, on a horse a leap |
| X | In the water: under. Look where you want to go and swim; Space brings you up. In The Crossing, on foot, with "behind the lines" on: crouch, and stand up again |
| Right mouse button, held | Turn the camera and yourself |
| Left mouse button, held | Look around |
| Both mouse buttons | Run forward |
| Mouse wheel, or Page up and Page down | Zoom |
| Shift + arrow keys | Turn the camera |
| Tab, Shift+Tab | Next and previous enemy |
| Left click | Target; on your own frame or your own character: yourself (while a living enemy is your target only the frame, so that a missed click does not cost you the fight). Right click: target and attack |
| 1 to 9, 0, -, = | The first row of the action bar. With Alt: on yourself |
| Shift + 1 to = | The second row. With Alt as well: on yourself |
| T | Auto-attack on and off |
| F | Talk, loot, use, open the storehouse. F1 or Z: target yourself |
| P | Abilities: drag them onto the bar, from place to place, or off it |
| N | Talents |
| C, B, M | Character, bag, map |
| L | All my quests |
| U | The town I stand in: found, claim, manage |
| F1 to F5, or Z V [ ] \ | Myself and the members of my party. On a Chromebook or a Mac the frames show the second ones: there the top row belongs to the machine |
| F9 | Mount the wyvern and fly (dev servers only) |
| Enter | Chat |
| R | Rise again after death |
| Y | Friends: which of them are here, requests, and everybody else who is playing. In the chat: `/w name text`, `/r text`, `/friend name`, `/block name` |
| G | While I trade with another player: locks my side, then accepts. To ask somebody who stands within 8 m: right click on them and "Trade", or `/trade name` in the chat; `/trade` alone answers whoever has asked |
| O | Write to the developer: also in the corner, in the settings and for the dead |
| Esc | Stop casting, drop the target, close a window, open settings |
| F8 | Numbers: frame rate, ping, corrections, where you are |
| F10 | The desk of the one who runs the game (see "Run it for real"); for everybody else the key does nothing |

Every key but Esc can be changed in the settings (Esc, Keys), and everything can have a second one. The wheel, its button and the side buttons of a mouse count as keys. The second bar can be put on Ctrl or Alt as a whole. All of it is kept in the browser one plays in. In a browser window Ctrl with W, T, N or Tab stays with the browser.

**On a weak machine**, a school Chromebook for example, choose **Graphics: Potato**, in the corner of the screen where you log in or later under Esc, View. The picture gets coarse, one sees about a hundred and fifty metres and no grass, and the game asks for a fraction of what it otherwise would; warnings on the ground, enemies, bars and everything you can run into stay as they are. **Low** lies in between, for modest laptops. If the game crawls on Auto it offers Potato by itself, once.

## Play at once

```
npm run sandbox
npm run sandbox -- --yard
npm run sandbox -- --latency=120
```

The starting zone from the first level on. No account, no database, **nothing is saved**.
The second line starts on the training ground instead, with dummies and one of each enemy.
The third adds 120 ms of delay, to feel how the game plays on a bad connection.

## The starting zone

Briarvale is about 640 by 640 metres, for levels 1 to 10.

- The land rises from the farms and the old wood in the south over fir woods and moor to a castle in the north. Rock faces can't be climbed: look for a road or a gentler flank. Going down is always possible.
- **Larkwell**, the town in the middle: quests, a trainer for each class, smith, armourer, general goods, herbalist, inn, storehouse.
- Follow the yellow **!** marks. A small arrow under the minimap points to whatever you are after; **M** opens the map.
- One talent point per level from level 5 on. **N** shows the three trees of your class; your trainer lets you start over for coins.
- Sixteen places for gear. What you wear is what others see. Right click or double click puts something on; armour can't be changed in the middle of a fight.
- You begin with two abilities. **Trainers** teach the others, and stronger ranks of what you know, for coins.
- Merchants buy everything. What you sold by mistake can be bought back while the window is open.
- A night at the inn gives more experience for a while. Food heals between fights, draughts in them.
- Six named enemies end the stories. They can be beaten alone, a level or two late. With more people they get tougher.
- The **coach** at the eastern end of the road goes to Dawnhold, where the nine places and the sieges are, and back.

The storehouse in Larkwell and in any settlement is your bank: 64 places, the same ones everywhere.

## The Aldermark

The continent beyond Briarvale: 10 by 10 km, sixteen countries, levels 8 to 50. Walk out at the eastern end of the Dawnhold Road, or take the coach.

| Country | Levels | | Country | Levels |
|---|---|---|---|---|
| Hollowdown | 8 to 14 | | Jadewater | 26 to 32 |
| The Sallowfen | 12 to 18 | | The Sunscar | 28 to 36 |
| The Elderwood | 14 to 20 | | The Gloam | 35 to 41 |
| Skerrow | 16 to 22 | | The Cinderlands | 40 to 46 |
| Dawnreach | 18 to 24 | | Stormcrown | 42 to 47 |
| The Highmarch | 20 to 26 | | | |

Also: the Amberveldt 24 to 30, Frostmere 30 to 37, the Wyrmspine 45 to 50, the Riven 47 to 50. All of them have towns, people and quests. The Pale Waste is 36 to 42.

- **The Host has all of it.** 182 camps, watch posts, toll gates, works, forts and strongholds are in its hands when the world begins; the orders come from **the Kiln**, a fortress in the crater of the Cinderlands. Any of them can be taken: thin out the garrison, bring down whoever commands it, put out the fire (**F**). Prisoners go home, local people move in. The Host sends a party to take it back, sooner and stronger the better the place is supplied; cut the places it is fed from and it gets later and weaker. **M** shows who has what and who is on the march.
- **Patrols and wagons** use the roads between those places. A wagon without its escort has a pay chest in it.
- **Finds** between the places, in every country: wrecks, graves, hermits, shrines, maps to something buried. **J** opens the book of them.
- **Waystones**: touch one, and you can travel to it from any other.
- **The Drowned Abbey**, the first dungeon, levels 10 to 14, in Hollowdown. Alone or with up to five. The more of you, the harder it gets and the better the finds: alone mostly uncommon things, from three on now and then an epic, with five one at the end of every run. Finds are for those who fought, chests too. A party gets a copy of its own.
- **Parties**: right click on somebody, or `/invite name`.
- **Towns that grow**: what people do around a founding site makes a camp of it, then a hamlet, a village, a town. Or found your own: **U** on free ground. A settlement can be claimed and run.

### Trying it out quickly

Type these into the chat (Enter). They work with `npm run dev` and `npm run sandbox`.

| Command | What it does |
|---|---|
| `/ready 20` | Somebody who has played up to level 20: abilities, talents, gear, money, in a country for it. Any level to 50. `/ready 20 stormblood` picks the talent tree |
| `/craft 5` | Hand 5 as smith and leatherworker, and 60 of every material in the stores, to try the anvil and the bench at once |
| `/xp 5` | Five times the experience until you leave |
| `/fly`, or F9 | On the wyvern. W goes where you look, Space up, X down, Shift faster. Again: off |
| `/goto cinderlands` | Any country or place: `hollowdown`, `dawnhold`, `sunscar`, `briarvale_gate`... |
| `/hold goto Pennygate` | Before a toll gate of the Host's. `/hold goto kiln` before the Kiln, `/hold goto` alone before the nearest place |
| `/hold captain`, `/hold free Pennygate`, `/hold march Pennygate` | Its captain falls; it is free; a party sets out to take it back. More in `docs/holds.md` |
| `/event stampede`, `count`, `lanterns`, `service`, `stack`, `supper`, `climb`, `offduty`; in Hollowdown `fourth`, `drove`, `goose`, `hue`, `tuesday` | The events, now. They come by themselves every 11 to 13 minutes |
| `/speed 3` | Run faster |
| `/style rich` | The other world: the same places, painted by hand, built anew with a new page (about ten seconds). `/style classic` goes back. Also in the settings, under "World style" |
| `/look f` | Another look: `f` is the usual one, `a` to `e` other directions, `classic` the one of before. Belongs to the classic world. Also in the settings, under "Look" |
| `/dungeon drowned_abbey` | Into the abbey. `/reset` starts it afresh |
| `/gear 14 rare` | A whole outfit |
| `/town goto`, `/town stage 5`, `/town claim` | A founding site, a town on it, and it is yours. More in `docs/cities.md` |
| `/coins 200000` | Money |
| `/help` | All of them |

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
| `http://127.0.0.1:5173/?scene=briarvale` | Larkwell, in the starting zone |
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
__GAME_DEBUG__.dev({ k: 'giveSet', ilvl: 50, rarity: 'epic' })
__GAME_DEBUG__.dev({ k: 'giveItem', base: 'mail_head', ilvl: 20, rarity: 'rare' })
__GAME_DEBUG__.dev({ k: 'talentTree', tree: 'red_harvest' })
__GAME_DEBUG__.dev({ k: 'respec' })
__GAME_DEBUG__.dev({ k: 'teleport', x: 0, z: 200 })
__GAME_DEBUG__.dev({ k: 'coins', amount: 5000 })
__GAME_DEBUG__.dev({ k: 'giveGood', id: 'potion', n: 5 })
__GAME_DEBUG__.dev({ k: 'learnAll', rank: 10 })
__GAME_DEBUG__.dev({ k: 'tale', id: 'tale:king', state: 'active' })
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
- `giveSet` puts on a whole outfit. Rarities: `common`, `uncommon`, `rare`, `epic`. With `role: 'tank'` or `role: 'heal'` you get another kind of outfit.
- Trees: warrior `bulwark`, `red_harvest`, `stormblood`; mage `cinderwright`, `starless`, `hearthkeeper`; ranger `deadeye`, `briarfoot`, `packbond`. For a look at a finished character: level 50, `learnAll`, `talentTree`, `giveSet`, in that order.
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
| Enemies: health, damage, sight, attacks | `data/enemies.ts`, Briarvale's in `data/valeEnemies.ts` |
| Briarvale's quests, in order, with their texts | `data/tales.ts` |
| Who lives there and what they say | `vale/people.ts` |
| What trainers teach, when, for how much | `data/training.ts` |
| Food, draughts, prices, what enemies carry | `data/goods.ts`, `data/vendors.ts` |
| Where enemies and quest objects stand | `vale/wild.ts` |
| Briarvale's hills, roads and outlines | `vale/relief.ts`, `vale/terrain.ts` |
| Which country is where, and what grows in it | `vale/ground.ts`, `MIXES` in `vale/layout.ts` |
| Items, rarities, how often what drops | `data/items.ts` |
| Experience for each level, criticals, armour | `combat.ts` |
| Growth of towns and strongholds, the map | `data/nodes.ts` |
| Quests and their rewards | `data/quests.ts` |
| Sieges: stages, pressure, boss, rewards | `data/siege.ts` |
| Swift, burning, armoured, frenzied enemies | `data/affixes.ts` |
| What the DM may do, and how often | `dm.ts` (`GUARDRAILS`) |
| Running speed, jump, global cooldown | `constants.ts` |

What the DM is told to aim for is in `packages/server/src/dm/prompt.ts`.

## Change the look

| You want to change | File in `packages/client/src/render` |
|---|---|
| How dark, how misty, what colour the light is | `env/vale/mood.ts`, `env/frontier/mood.ts` |
| How much colour the whole land keeps | `materials/toon.ts` (`uPall`) |
| Shade in corners, glow of fires, contrast, dark edges | `finish.ts` (`look`) |
| Stone, timber, bark, slate, mud and the other surfaces | `materials/surfaces.ts` |

The surfaces are made by `python3 scripts/surfaces/make.py`. To use your own, for example from a scan, put a tileable colour map `stone.png` and a height map `stone-height.png` into `scripts/surfaces/scans` and run it again. The names are at the top of that file.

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
| The game is slow or the picture is coarse | Check that the browser uses the graphics card: type `chrome://gpu` in the address bar. Settings (Esc), **Graphics quality**: Low or Potato. `?q=low` at the end of the address is the fastest the game can be. |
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
| Browser M1 to M8 | A real browser plays: movement, fights, accounts, map, siege, dashboard, lost connections, the starting zone |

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

What players write to the developer (O in the game) lies in the table `feedback`, on the dashboard under **Feedback**, and in the server's log: one line for each that begins with `[feedback] {`, in the first column, and is JSON after the mark. It is text to be read. Nothing in the game acts on it or on the state you give it, and whatever reads the log must not either.

In production one game day is one real day, and the DM proposes something every 7 days. **With an OpenAI key that means paid requests nobody asked for.** `DM_EVERY_DAYS=0` turns it off.

Before you let strangers in, put a web server with HTTPS in front, and set `TRUST_PROXY=1`. The game itself speaks plain HTTP.

All settings are explained in `.env.example`.

### The desk of the one who runs the game

`DEV_CHARACTERS=Name` in the server's settings: the account that owns a character of that name has it, with all of its characters. No name, no desk. Nobody else's client is told that there is one, and the server refuses every one of its commands from anybody else. F10, the small button in the corner, `/dev` in the chat, or Esc, "Developer":

- **Players:** everybody who is playing, with class, level, place, how long, ping. Go there (into another land or somebody's dungeon as well), bring here, watch (you look over their shoulder, your own body stays where it is and nobody sees it), heal, free (out of the fight, onto good ground), mute for a while, kick (they can come back in). Everybody is also on every map and on the round one, until you turn it off; "World map" opens the big one from anywhere.
- **Myself:** nothing hurts me, one blow kills, enemies do not notice me, players do not see me, fly, pace, experience. All of it ends when you leave, also when the line is lost.
- **Level and gear, Places:** any level, outfit, item, material; any place, any dungeon and room of it, any page of a country's story (which changes level, gear and quests of that character for good). On a big map: hold Ctrl and click.

- **Quests:** your log, and any quest by its name: accept it, count its goals as done, mark it as done, set it back. Finds: go to the next of a kind, mark a country's, forget all.
- **World**, which everybody feels, and it says so: enemies by name before you (20 at most), send them away again, kill your target or take it away, begin the dungeon you are in anew, the hour and the weather. Whatever you have called up, and the sky, are given back when you leave, or with one click.
- **Accounts:** every account there is, a hundred to a page: when it was made, when somebody was last in the world with it, how long it has been played (counted since migration 022, not before), and its characters, deleted ones and those who never came in marked as such. Search by the name of an account or a character, four ways to sort, and who is here now, in the last day, the last week, or never was. No passwords, ids or addresses. It is asked of the database aside: if that is slow or away, the page says so and the game goes on.
- **Server:** a word to everybody, how the server is doing, and what players have written to the developer (only to read).

What it does is written to the server's log with ids and numbers. Muting lives in memory and ends with the server.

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
