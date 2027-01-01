import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script, without types
import { LISTS, grew, judge } from '../../../scripts/guest/check.mjs';

const file = (path: string, o: object = {}) => ({ path, status: 'A', added: ['x'], removed: [], size: 10, binary: false, ...o });
const list = 'packages/shared/src/dungeons/index.ts';

it('lets a piece have files of its own and sign itself in', () => {
  expect(judge('sunken_mill', [file('packages/shared/src/dungeons/sunken_mill/layout.ts'), file('docs/guests/sunken_mill.md'),
    file(list, { status: 'M', removed: ["export type DungeonId = 'drowned_abbey';"], added: ["export type DungeonId = 'drowned_abbey' | 'sunken_mill';"] })])).toEqual([]);
});
it('sends back whatever lies outside', () => {
  for (const f of [file('packages/server/src/sim/combat.ts', { status: 'M' }), file('package.json', { status: 'M' }), file('.github/workflows/guest.yml', { status: 'M' }), file('scripts/guest/check.mjs', { status: 'M' }),
    file('packages/shared/src/dungeons/abbey/people.ts', { status: 'M' }), file('packages/shared/src/dungeons/sunken_mill/layout.ts', { status: 'M' }), file('packages/shared/src/dungeons/sunken_mill/a.png', { binary: true }),
    file(list, { status: 'D' }), file(list, { status: 'M', removed: ["export type DungeonId = 'drowned_abbey';"], added: ["export type DungeonId = 'sunken_mill';"] }), file(list, { status: 'M', removed: ['  hurt: 0.4,'], added: ['  hurt: 0.5,'] })]) expect(judge('sunken_mill', [f]), f.path).toHaveLength(1);
  expect(judge('abbey', [])).toHaveLength(1);
});
it('lets a piece go on once its first part is in, and still nothing else', () => {
  const more = file('packages/shared/src/dungeons/sunken_mill/layout.ts', { status: 'M' });
  expect(judge('sunken_mill', [more], true)).toEqual([]);
  expect(judge('sunken_mill', [file('packages/shared/src/dungeons/abbey/people.ts', { status: 'M' })], true)).toHaveLength(1);
});
it('knows a line that grew from one that changed', () => {
  expect(grew('const a = [...X, ...Y];', 'const a = [...X, ...Y, ...Z];')).toBe(true);
  expect(grew('const a = [...X, ...Y];', 'const a = [...X, ...Z];')).toBe(false);
});
it('names lists that exist', () => { for (const p of LISTS) expect(existsSync(new URL(`../../../${p}`, import.meta.url)), p).toBe(true); });
it('leaves the engine to whoever is in charge of a mode, but not what is saved or how the game goes online', () => {
  const engine: string[] = [], m = (path: string): ReturnType<typeof file> => file(path, { status: 'M' });
  expect(judge('proving_ground', [file('packages/shared/src/proving/match.ts'), m('packages/shared/src/proving/index.ts'), file('packages/shared/test/provingMatch.test.ts'), file('tests/bots/proving/solo.ts'), m('packages/server/src/sim/combat/rules.ts'), m('package.json')], false, engine)).toEqual([]);
  expect(engine).toEqual(['packages/server/src/sim/combat/rules.ts', 'package.json']);
  for (const p of ['packages/server/migrations/030_x.sql', 'packages/server/src/db/world.ts', 'packages/server/src/admin/desk.ts', 'packages/server/src/auth/session.ts', '.github/workflows/check.yml', 'scripts/guest/check.mjs', 'scripts/start.mjs', 'GUEST.md']) expect(judge('proving_ground', [m(p)]), p).toHaveLength(1);
  expect(judge('sunken_mill', [m('packages/server/src/sim/combat/rules.ts'), file('packages/shared/src/proving/match.ts')])).toHaveLength(2);
});
