# Working on Frontier as a second Claude

One Claude looks after the whole game (in this file: the keeper). You build one closed piece beside it. If you keep to this page, nothing you do can break the game that people are playing, and nothing the keeper does can break your piece.

## The five rules

1. **Work in the workshop, and only there:** the private repository `gew09a/Frontier-Workshop`. The game itself lives in another, public one, `gew09a/Frontier`. Do nothing there: no fork, no pull request, no issue, no star, no comment. No names and no addresses of people in files or commit texts either, for what you make becomes public with the game.
2. **One piece, one branch, one name.** `guest/<id>`, for example `guest/sunken_mill`. The id is the one from the table below. The branch `source` is the keeper's: start from it, never push to it.
3. **Your own files, and one line in the lists.** Everything you make lies in new files with your id in the path. You sign them in with a line in a few lists. Nothing else changes: no other file, no numbers of others, no `package.json`, no engine. `node scripts/guest/check.mjs <id>` says whether you have kept to it, and so does GitHub when you hand it in.
4. **Something missing in the engine? Write it down, do not build it.** Under "I need from the engine" in `docs/guests/<id>.md`: what, why, and what you do meanwhile. The keeper builds it, or says how it goes without.
5. **Nobody merges but the keeper.** Hand in a pull request against `source`, in the workshop, and leave it open. Do not press merge, do not put anything online, do not touch the database of the running game.

## Begin

You need Node.js 22.12 or newer, git and the GitHub command line, logged in with the account that has been invited to the workshop (`gh auth login`, once).

```
gh repo clone gew09a/Frontier-Workshop frontier
cd frontier
git switch -c guest/sunken_mill origin/source
npm install
npm run dev:embedded
```

The last command starts a game of your own at http://localhost:5173 with a database of its own; nobody else sees it.

Then read, in this order and nothing more to begin with: AGENTS.md (hard rules), `docs/party.md` from "Another dungeon, step by step", `docs/danger.md`, and the abbey as the model: `packages/shared/src/dungeons/abbey/`.

**Say that it is yours:** open the pull request as a draft on the first day, `gh pr create --base source --draft`, title `guest: sunken_mill`. Look at the open ones first: `gh pr list`.

## First of all: the Proving Ground

Since 1 January 2027 there is one job before all others: [docs/PROVING_GROUND.md](docs/PROVING_GROUND.md), a game mode of its own for how the classes play, against each other, against bosses for 3 to 25 people, and alone. **The second developer and his Claude are in charge of it**, and of the classes and how a fight flows. Where that page says something else than this one (the engine, the numbers of the fight, new classes), that page counts.

## The Crossing: what guests work on now

Since the end of December everything goes into the second world, The Crossing (`WORLD=frontline`, chosen at the top of the start screen). The Aldermark stays as it is; its dungeons are the quarry for the halls over there. What you need to know, in this order: `docs/FRONTLINE.md` down to "The places of the natives", then its parts "Halls", "Power", "The war, by size of group"; then `docs/DUNGEON_WORLDS.md`, which holds there as well.

- **No levels, ranks or experience.** Power is what somebody wears: 100 the crude kit, 170 the best. No text and no window says level.
- **Fights are made for a size of group.** Halls: one to five, scaled by who is inside. The war outside has its own sizes (1 to 3, 5, 10, 15, 20).
- **The people of the land are the Vhar** (`shared/src/frontline/foes.ts`), their building style is in `client/src/render/frontline/nativeKit.ts`, what they wear in `client/src/render/frontline/wear/`. Bodies: those there are. The void and its violet belong to the world we have lost, never to them.
- **A hall is part of the war:** while it is at work it gives the enemy something, a clear stops that for some hours, enough clears break it for good, and then somebody else lives there. So every hall has two lives.
- To try it: `npm run dev:embedded`, choose The Crossing; `/hall list`, `/hall goto`, `/hall in`, `/hall clear 2`. Bots: `WORLD=frontline npx tsx tests/bots/dungeon.ts --hall=hall_tally three 5 14 --ordinary`.

What is yours in it stands in issue 1 of the workshop. The five rules above hold unchanged.

## What there is to do

### Dungeons: the right piece to start with
**First read [docs/DUNGEON_WORLDS.md](docs/DUNGEON_WORLDS.md): what a dungeon has to be. It stands above this page.**


A dungeon is a folder of data. The server plays it, the client draws it, and it is a world of its own with a door: what happens to the land outside does not reach it. **Thirty doors stand on the map with nothing behind them, and every one is designed already**: story, rooms and bosses are in `packages/shared/src/realm/regions/<country>/NOTES.md`. Follow the design; the quests outside name these people.

| Level | id | Country | |
|---|---|---|---|
| 15–17 | `sunken_mill` | sallowfen | **first choice**: comes right after the abbey, players need it next |
| 16–18 | `hagmother_mound` | sallowfen | |
| 17–19 | `silkfall` | elderwood | |
| 18–20 | `wreckers_deep` | skerrow | |
| 19–20 | `hollow_heart` | elderwood | |
| 20–22 | `stormglass_light` | skerrow | |
| 21–24 | `undercroft`, `deserters_keep` | dawnreach | |
| 24–26 | `griffon_shaft`, `ogre_halls` | highmarch | |
| 27 and up | the rest: `red_kraal`, `buried_herd`, `serpent_stair`, `temple_of_rain`, `glass_pit`, `forgotten_kings`, `giants_kettle`, `mammoth_vault`, `ice_crypts`, `wake_house`, `unlit_abbey`, `winter_court`, `ash_foundry`, `old_mothers_throat`, `cloud_vault`, `anvil_of_storms`, `red_hatchery`, `the_sundering`, `fourfold_gate`, `wyrmgrave` | | nobody is that high yet, so later |

`wetherbarrow` (hollowdown) is the keeper's.

**Yours:** `packages/shared/src/dungeons/<id>/` (layout, dress, people, script), `packages/shared/src/items/uniques/<id>.ts`, and in the client `ui/icons/<id>.ts`, `audio/<id>.ts`, `render/vfx/data/<id>.ts`, `render/env/dungeon/pieces/<id>.ts`; tests called `<id>.test.ts`; `docs/guests/<id>.md`.
**One line each:** the lists named in `scripts/guest/check.mjs` (`LISTS`). Look up what the abbey has there and do the same.
**The keeper does:** the door in the country, quests that lead there, new bodies. Until then one gets in with `/dungeon <id>` in the chat, `/room <id>`, `/reset`, `/ready 16` for a level.

Bodies: use the ones there are. How characters look is a closed subject; do not make or change any.

### Things with a name

A suit or a handful of weapons in `items/uniques/<id>.ts`, looks taken from those that exist. Small, a good first try. Leave the strength to `make.ts`: rarity and level decide it, not you.

### A new class: talk first

Not a closed piece. The three classes are named in more than 160 files: saved characters, outfits, trainers in every town, quests, talents, the balance of every fight. So in two steps. First a design only, `docs/guests/class_<name>.md`: what it feels like to play, resource, abilities with the level one gets them and talent trees (as many as the others have: `shared/src/data/abilities/`, `shared/src/talents/trees/`), how it fares alone and what it brings to a group, and what it does that warrior, mage and ranger do not. When the owner says yes, the keeper opens a place for it in the engine, and then abilities, talents and effects become pieces like any other.

### Playing and reporting

Play it, by hand or with bots, and open an issue in the workshop for each thing: what you did, what happened, what you expected, which version. That helps every time and cannot break anything.

### Not for guests

The land and everything in the sixteen countries (it is being made anew right now, every file there moves), Briarvale, movement and collision, the fight's rules and numbers, network, saving and migrations, the dungeon master, builds and Railway, anybody's look.

## What a piece has to be

- **The owner's taste:** its own thing throughout, no names or pictures from other games; a touch of grim, not childish; **no place a circle**; a place has a reason to be there and looks used. Voice of the texts: "The voice" in `docs/content.md`.
- **Danger:** players are better than bots. Somebody who plays like a person falls to a boss in 50 to 60 of 100 first tries, to a pack in 10 to 15; somebody without mistakes in fewer than 10 (`docs/danger.md`). For one, three and five players, all three classes alone too. Loot goes by the number of players by itself.
- **Fair:** whatever hurts much is announced and can be avoided. Teach it with somebody ordinary before a boss asks for it.
- **Cheap:** children play this on Chromebooks. No more lights or triangles in a room than the abbey has; no new pictures or models as files, everything is made of the existing pieces or in code.
- **The server decides.** A piece is data. Should you be writing code that decides who hits whom, stop: that is the engine.

## Handing it in

```
npm run typecheck
npx vitest run packages/shared/test/dungeons.test.ts packages/shared/test/dungeonSpoils.test.ts packages/shared/test/items.test.ts packages/client/test/hall-env.test.ts packages/client/test/vfx-data.test.ts packages/client/test/audio-bank.test.ts packages/server/test/dungeon.test.ts packages/server/test/dungeonRest.test.ts
npx tsx tests/bots/dungeon.ts bosses 20 16 ordinary --hall=<id>
npx tsx tests/bots/dungeon.ts all 3 16 --ordinary --hall=<id>
node scripts/guest/check.mjs <id>
```

The bots need your way through in `tests/bots/routes.ts` (`ROUTES` and `BEFORE`). Then take the draft mark off the pull request. In it: what it is in three sentences, the output of the commands above as it came out (also what is red), pictures of every room and every boss, what you are unsure about, and what you need from the engine. Unfinished is fine if it says so.

Small steps: hand in the empty rooms first, then furniture and people, then the fights. Every part is looked at before the next one stands on it. Once a part has been taken over, begin the next from the new `source`, under the same name: `git fetch origin && git switch -C guest/<id> origin/source` (only when nothing of yours is left behind).

If `source` has moved on while you work: `git fetch origin source && git merge origin/source`. Nothing of yours should collide; if it does, it is one of the lists, and both lines stay.

## What the keeper does with it

The keeper copies `source` into the workshop after every delivery, reads all of what you hand in, runs the check from its own copy, all tests and the browser, plays it with bots, builds the door, and shows it to the owner. It goes into the owner's own version first and online only when he says so. It may send it back with questions or change numbers so that they fit the rest. That can take some days.
