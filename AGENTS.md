# AGENTS

## Layout
```
packages/shared   Data, wire protocol, pure rules (movement, combat, threat, nodes, siege, DM schemas). No I/O, no DOM, no Node APIs.
packages/server   Authoritative game server: net/ (gateway, validation), sim/ (zones, combat, AI), world/ (nodes, quests, siege), db/, dm/, admin/
packages/client   Vite + Three.js. net/ game/ input/ render/ ui/ audio/ debug/ ; admin.html = GM dashboard
tests/e2e         Playwright
tests/bots        Headless WebSocket bots + load test
scripts/          dev startup, verify runners
```

## Commands
| | |
|---|---|
| `npm install` | install all workspaces |
| `npm run dev` | database + migrations + server + client |
| `npm run sandbox` | combat sandbox only, no database, nothing saved |
| `npm run typecheck` | all packages |
| `npm test` | Vitest |
| `npm run test:e2e` | Playwright |
| `npm run verify:mN` | milestone gate |

## Hard rules
1. **Server owns state.** Clients send intents only. Never trust a client position, damage, cooldown or timestamp.
2. **All client input goes through `packages/server/src/net/validate.ts`.** No second parser.
3. **Prediction uses the server's code.** Movement lives once, in `shared/src/movement.ts`. Never fork it.
4. **Rules live in `shared` as pure functions**, with a Vitest test. Numbers live in `shared/src/data`.
5. **Feedback on key-down.** Any player action must show/sound something the same frame. The server confirms or rolls back.
6. **Render never touches sim.** VFX, UI, audio read state and events; they never write them.
7. **DB fails closed.** Never add an in-memory fallback.
8. **DM directives never mutate the world outside `applyDirective`**, and only when `APPROVED`.
9. No non-goals (SPEC §4).
10. No per-frame allocation in render loops: pool vectors, particles, DOM nodes.

## Style
Strict TypeScript, ESM, no default exports, no classes where a function will do. Comments say *why*. Files under ~500 lines.

## Definition of done
Verification command run, real output seen, `STATUS.md` updated, one commit per milestone.
