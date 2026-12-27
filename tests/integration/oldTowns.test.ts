import type { CivicAct, TownBook, WireTown } from '@frontier/shared';
import { BUILDINGS, foundingSites, isLotName, planOf, type BuildingId } from '@frontier/shared/settlements';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { surveyRealm } from '../../packages/server/src/world/realm/settle.ts';
import { oldLots } from '../../packages/server/src/world/settlements/oldLots.ts';
import { keepsNear } from '../../packages/server/src/world/settlements/regions.ts';
import type { Bot } from '../bots/client.ts';
import { dev, start } from './adventure.ts';
import { createDatabase, createHero, play, sql, until } from './support.ts';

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
});
