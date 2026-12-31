import { expect, it, vi } from 'vitest';

/** The pages of the dev panel for the second world: everything they send is understood, and none of it is of the first one. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { ENEMIES, ITEM_BASES } from '@frontier/shared';
import { clientMsgSchema } from '@frontier/shared/validation';
import { POWERS, wearable } from '../src/ui/windows/dev/front/kit.ts';
import { COUNTRY, MOVING, nodeChoice } from '../src/ui/windows/dev/front/places.ts';
import { frontTales, questsAt } from '../src/ui/windows/dev/front/quests.ts';
import { AT_PLACE, AT_POST, BEHIND, POWERS_OF_FOES, WAR_GATE } from '../src/ui/windows/dev/front/world.ts';
import { levelText } from '../src/ui/windows/dev/kit.ts';

const understood = (cmd: object): boolean => clientMsgSchema.safeParse({ t: 'dev', cmd }).success;

it('sends only what the server understands', () => {
  for (const [id] of nodeChoice()) { for (const [text, cmd] of AT_PLACE) expect(understood(cmd(id, 8)), `${text} ${id}`).toBe(true); expect(understood({ k: 'goto', to: `place:${id}` })).toBe(true); }
  for (const cmd of [...AT_POST.map(([, c]) => c(6)), ...BEHIND.map(([, c]) => c(1)), ...WAR_GATE.map(([, c]) => c())]) expect(understood(cmd), JSON.stringify(cmd)).toBe(true);
  for (const [kind, , all] of COUNTRY) { expect(all().length, kind).toBeGreaterThan(0); for (const [to] of all()) expect(understood(kind === 'cave' ? { k: 'front', do: 'cave', n: 10 + Number(to) } : { k: 'goto', to }), to).toBe(true); }
  for (const [to] of MOVING) expect(understood({ k: 'goto', to: `${to}:49` })).toBe(true);
  for (const t of frontTales()) expect(understood({ k: 'goto', to: `giver:${t.id}` }), t.id).toBe(true);
  for (const [level] of POWERS_OF_FOES) expect(understood({ k: 'spawn', id: 'front:spear', n: 1, level: Number(level) })).toBe(true);
  for (const [s] of POWERS) expect(understood({ k: 'giveItem', base: 'sword', ilvl: Number(s), rarity: 'rare' })).toBe(true);
});
it('has this world\'s places, quests and gear', () => {
  expect(nodeChoice()).toHaveLength(14); expect(levelText(15)).toBe('power 130'); expect(POWERS.map(([, t]) => t)).toEqual(expect.arrayContaining(['100, tier 1', '170, tier 8']));
  const all = frontTales(), camp = questsAt(all, 'shore.0', '', false); expect(camp.length).toBeGreaterThan(3); expect(camp.every((t) => t.front!.node === 'shore.0' && !t.front!.board)).toBe(true);
  expect(questsAt(all, '', 'report duty', false).map((t) => t.id)).toContain('tale:shore:muster'); expect(questsAt(all, 'shore.0', '', true).length).toBeGreaterThanOrEqual(camp.length);
  for (const c of ['warrior', 'mage', 'ranger'] as const) { const ids = wearable(c).flatMap((g) => g.ids); expect(new Set(ids).size).toBe(ids.length); expect(ids.every((id) => ITEM_BASES[id])).toBe(true); expect(ids.length).toBeGreaterThan(15); }
  expect('front:spear' in ENEMIES).toBe(true);
});
