import type { CivicAct, TownBook, WireTown } from '@frontier/shared';
import { BUILDINGS, foundingSites, isLotName, planOf, type BuildingId } from '@frontier/shared/settlements';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';
import { oldLots } from '../../packages/server/src/world/settlements/oldLots.ts';
import { lotsOn } from '../../packages/server/src/world/settlements/landLots.ts';
import { keepsNear } from '../../packages/server/src/world/settlements/regions.ts';
import type { Bot } from '../bots/client.ts';
import { dev, start } from './adventure.ts';
import { createDatabase, createHero, play, sleep, sql, until } from './support.ts';

/**
 * Towns out of the last version before they grew by rule: a camp, a town with a harbour and two works under way, a metropolis with
 * works on a lot. The rows are what that version has written (old-towns.json), only the names of the player are left open.
 */
interface Row { id: string; x: number; z: number; yaw: number; name: string; stage: number; xp: number; treasury: number; steward: string | null; state: { built: { kind: BuildingId; lot: string }[]; works: { kind: BuildingId; lot: string; left: number; whole: number }[]; tax: number; study: unknown; news: unknown[] } }
const towns = (b: Bot): Map<string, WireTown> => { let all = new Map<string, WireTown>(); for (const m of b.messages) if (m.t === 'towns') { if (m.full) all = new Map(); for (const t of m.towns) all.set(t.id, t); } return all; };
const book = (b: Bot, id: string): TownBook | null => { let last: TownBook | null = null; for (const m of b.messages) if (m.t === 'townbook' && m.book?.id === id) last = m.book; return last; };

describe('towns out of an old save', () => {
  beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
  it('keep everything somebody has paid for, and every building comes to live next to where it was', async () => {
    const db = await createDatabase('oldtowns'), ENV = { START_ZONE: 'continent' }, first = await start(db, ENV), hero = await createHero(first.api);
    first.child.process.kill('SIGKILL'); await first.child.exited;
    const old = JSON.parse(readFileSync(new URL('old-towns.json', import.meta.url), 'utf8').replaceAll('@hero', hero.character.id).replaceAll('"Hero"', JSON.stringify(hero.character.name))) as Record<string, Record<string, unknown>[]>;
    for (const [table, rows] of Object.entries(old)) { await sql(db, `delete from ${table}`); for (const r of rows) await sql(db, `insert into ${table} select * from jsonb_populate_record(null::${table}, $1::jsonb)`, [JSON.stringify(r)]); }
    // Worked out before anybody is in the world: while this process thinks it answers nobody, and the server lets go of whoever is silent for twenty seconds.
    // A town looks the way its ground does today and not the way it was saved: so the server has it too (world/settlements/towns.ts), and the land may have been worked over since.
    const was = old['settlements'] as unknown as Row[], lies = new Map(foundingSites().map((s) => [s.id, s.yaw])), plans = new Map(was.map((r) => [r.id, planOf({ id: r.id, x: r.x, z: r.z, yaw: lies.get(r.id) ?? r.yaw, origin: 'site', keeps: keepsNear(r.x, r.z) })]));
    const s = await start(db, ENV), b = await play(s.url, hero);
    const ask = (act: CivicAct): void => b.send({ t: 'civic', act });
    await b.waitFor('the towns', () => was.every((r) => towns(b).get(r.id)?.name === r.name), 60_000);
    for (const r of was) {
      dev(b, { k: 'town', do: 'goto', id: r.id }); ask({ k: 'look', id: r.id });
      await b.waitFor(`the book of ${r.name}`, () => book(b, r.id) !== null && towns(b).get(r.id)!.built.every((q) => isLotName(q.lot)), 90_000);
      const now = towns(b).get(r.id)!, k = book(b, r.id)!;
      expect(now).toMatchObject({ stage: r.stage, name: r.name, x: r.x, z: r.z, steward: r.steward ? hero.character.name : null });
      expect(k.built.map((q) => q.kind).sort()).toEqual(r.state.built.map((q) => q.kind).sort()); expect(k.built.some((q) => q.shut || q.harmed), r.name).toBe(false);
      if (r.steward) expect(k).toMatchObject({ say: 'steward', tax: r.state.tax, home: r.id === 'gloamwood_founding_1' });
      expect(Math.abs(k.treasury - r.treasury)).toBeLessThan(100); expect(k.standing).toBeGreaterThan(500);
      // They go on where they were, with what was left to do.
      expect(k.works.map((w) => [w.kind, w.whole])).toEqual(r.state.works.map((w) => [w.kind, w.whole])); for (const [i, w] of k.works.entries()) { expect(w.left).toBeLessThanOrEqual(r.state.works[i]!.left); expect(w.left).toBeGreaterThan(r.state.works[i]!.left - 400_000); }
      // ── Where to ──
      const plan = plans.get(r.id)!, before = oldLots(r.id)!, taken = new Set<string>();
      for (const o of [...r.state.built, ...r.state.works]) {
        const to = [...k.built, ...k.works].find((q) => q.kind === o.kind)!, size = BUILDINGS[o.kind].lot; expect(taken.has(to.lot) && size !== 'green' && size !== 'ring', `${r.name}: ${o.kind}`).toBe(false);
        if (size === 'green' || size === 'ring') { expect(to.lot).toBe(size); continue; }
        const at = before.get(o.lot)!, far = (l: { x: number; z: number }): number => Math.hypot(l.x - at.x, l.z - at.z), mine = plan.lots.find((l) => l.name === to.lot)!; expect(mine.kind).toBe(size);
        // Nobody nearer has been free: the ones before him have chosen first.
        for (const l of plan.lots) if (l.kind === size && l.from <= r.stage && !taken.has(l.name)) expect(far(mine), `${r.name}: ${o.kind}`).toBeLessThanOrEqual(far(l) + 1.5);
        taken.add(to.lot);
      }
      // Whoever works there stands by the new door.
if (r.stage >= 5) for (const [kind, title] of [['inn', 'Innkeeper'], ['smithy', 'Weaponsmith'], ['chapel', 'Priestess'], ...(r.id === 'hollowdown_founding' ? [['stables', 'Coachman|Groom|Ostler|Coach']] : [])] as [BuildingId, string][]) {
        const at = plan.lots.find((l) => l.name === k.built.find((q) => q.kind === kind)!.lot)!; dev(b, { k: 'teleport', x: at.x + Math.sin(at.yaw) * (at.hz + 1.5), z: at.z + Math.cos(at.yaw) * (at.hz + 1.5) });
        await b.waitFor(`somebody at the ${kind} of ${r.name}`, () => [...b.entities.values()].some((e) => Math.hypot(e.x - at.x, e.z - at.z) < 17 && new RegExp(title).test(JSON.stringify(e))), 60_000);
      }
    }
    // And that is how it is written down from now on: the same rows, but for the lots and what time has passed.
    const lots = async (): Promise<Row[]> => (await sql(db, 'select * from settlements order by id')) as unknown as Row[];
    await until('the new lots in the database', async () => (await lots()).every((r) => [...r.state.built, ...r.state.works].every((q) => isLotName(q.lot))));
    for (const r of await lots()) { const o = was.find((q) => q.id === r.id)!; expect(r).toMatchObject({ name: o.name, stage: o.stage, steward: o.steward, x: o.x, z: o.z }); expect(r.xp).toBeGreaterThanOrEqual(Math.floor(o.xp * 0.99)); expect(r.state).toMatchObject({ tax: o.state.tax }); expect(r.state.built.length).toBe(o.state.built.length); expect((r.state.study as { track?: string } | null)?.track).toBe((o.state.study as { track?: string } | null)?.track); expect(r.state.news.length).toBeGreaterThanOrEqual(o.state.news.length); }
    await b.close();
  }, 500_000);

  /**
   * One save of each kind: from before the towns grew by rule, from the land before the six countries were made anew, and from the land since. Nobody has to come by for it, it happens
   * once, and whoever starts the server a second time finds everything where it was.
   */
  it('on whatever land they were saved, have every building next to where it stood, and that once', async () => {
    const db = await createDatabase('landtowns'), ENV = { START_ZONE: 'continent' }, first = await start(db, ENV); first.child.process.kill('SIGKILL'); await first.child.exited;
    const old = (JSON.parse(readFileSync(new URL('old-towns.json', import.meta.url), 'utf8')) as { settlements: (Row & { region: string; updated_at: string })[] }).settlements, model = old.find((r) => r.id === 'gloamwood_founding_1')!, sites = new Map(foundingSites().map((s) => [s.id, s]));
    const LOTS: Readonly<Record<string, string>> = { l1: 'l.1', l2: 'l.2', m1: 'm.1', m2: 'm.2', m3: 'm.3', m4: 'm.4', m5: 'm.5', m6: 'm.6', m7: 'm.7', s1: 's.1' }, renamed = <B extends { lot: string }>(l: readonly B[]): B[] => l.map((b) => ({ ...b, lot: LOTS[b.lot] ?? b.lot }));
    const saved = (id: string, name: string, at: string): typeof model => { const s = sites.get(id)!; return { ...model, id, name, x: s.x, z: s.z, region: s.region!, updated_at: at, state: { ...model.state, built: renamed(model.state.built), works: renamed(model.state.works) } }; };
    const rows = [old.find((r) => r.id === 'hollowdown_founding')!, saved('sunscar_founding_2', 'Dry Rise', '2026-12-26T12:00:00Z'), saved('amberveldt_founding_3', 'Tall Rise', '2026-12-27T23:00:00Z')].map((r) => ({ ...r, steward: null, state: { ...r.state, steward: null, helpers: [], founder: null, study: null } }));
    await sql(db, 'delete from settlements'); for (const r of rows) await sql(db, 'insert into settlements select * from jsonb_populate_record(null::settlements, $1::jsonb)', [JSON.stringify(r)]);
    type Kept = Row & { state: Row['state'] & { lay?: Record<string, [number, number]> } }; const read = async (): Promise<Map<string, Kept>> => new Map(((await sql(db, 'select * from settlements order by id')) as unknown as Kept[]).map((r) => [r.id, r]));
    const s = await start(db, ENV); await until('every town to be written down with where its lots lie', async () => { const now = await read(); return rows.every((r) => now.get(r.id)?.state.lay); }, 120_000);
    const now = await read(), lines = s.child.output().split('\n').filter((l) => rows.some((r) => l.includes(`(${r.id}):`))); expect(lines, lines.join('\n')).toHaveLength(3); s.child.process.kill('SIGKILL'); await s.child.exited;
    for (const [id, land] of [['sunscar_founding_2', 'b61f596cd'], ['amberveldt_founding_3', '78691067d']] as const) {
      const o = rows.find((r) => r.id === id)!, k = now.get(id)!, at = sites.get(id)!, plan = planOf({ id, x: at.x, z: at.z, yaw: at.yaw, origin: 'site', keeps: keepsNear(at.x, at.z) }), was = lotsOn(land, id)!, taken = new Set<string>(); let far = 0;
      expect(k).toMatchObject({ name: o.name, stage: o.stage, x: o.x, z: o.z }); expect(k.state.built.map((b) => b.kind)).toEqual(o.state.built.map((b) => b.kind)); expect(k.state.works.map((b) => b.kind)).toEqual(o.state.works.map((b) => b.kind)); expect(k.treasury).toBeGreaterThan(o.treasury * 0.99);
      [...o.state.built, ...o.state.works].forEach((b, i) => {
        const size = BUILDINGS[b.kind].lot, to = [...k.state.built, ...k.state.works][i]!; if (size === 'green' || size === 'ring') { expect(to.lot).toBe(size); return; }
        const from = was.get(b.lot)!, away = (l: { x: number; z: number }): number => Math.hypot(l.x - from.x, l.z - from.z), mine = plan.lots.find((l) => l.name === to.lot)!; expect(mine.kind).toBe(size);
        for (const l of plan.lots) if (l.kind === size && l.from <= o.stage && !taken.has(l.name)) expect(away(mine), `${o.name}: ${b.kind}`).toBeLessThanOrEqual(away(l) + 1.5);
        taken.add(to.lot); far = Math.max(far, away(mine)); expect(k.state.lay![to.lot]).toEqual([Math.round(mine.x), Math.round(mine.z)]);
      });
      // What was saved on the land there is now has not gone anywhere.
      if (land === '78691067d') { expect(far).toBeLessThan(20); expect(k.state.built).toEqual(o.state.built); }
    }
    expect(now.get('hollowdown_founding')!.state.built.every((b) => isLotName(b.lot))).toBe(true);
    const again = await start(db, ENV); await until('the towns to be looked at once more', () => sleep(20_000).then(() => true), 60_000); const then = await read();
    for (const r of rows) { const [p, q] = [now.get(r.id)!, then.get(r.id)!]; expect(q.state.built).toEqual(p.state.built); expect(q.state.works.map((w) => [w.kind, w.lot])).toEqual(p.state.works.map((w) => [w.kind, w.lot])); expect(q.state.lay).toEqual(p.state.lay); }
    expect(again.child.output()).not.toMatch(/stand elsewhere now|from a save of the first towns|written down nowhere/);
  }, 400_000);
});
