import type { WarDevCommand, WireHold, WireMarch } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { dev, start } from './adventure.ts';
import { open } from './rig.ts';
import { createDatabase, createHero, play, sql, until } from './support.ts';

/** Who has which hold survives the process, and so does whoever is on the road to take one back. */
const ENV = { START_ZONE: 'continent' };
const holds = (b: Bot): Map<string, WireHold> => { const all = new Map<string, WireHold>(); for (const m of b.messages) if (m.t === 'war') { if (m.full) all.clear(); for (const h of m.holds) all.set(h.id, h); } return all; };
const marches = (b: Bot): readonly WireMarch[] => { let last: readonly WireMarch[] = []; for (const m of b.messages) if (m.t === 'marches') last = m.list; return last; };
const hold = (b: Bot, what: WarDevCommand['do'], id?: string): void => dev(b, { k: 'hold', do: what, ...(id ? { id } : {}) });

describe('the war in the database', () => {
  it('kill -9 after two holds have been freed: they are free, one is marched on, and the rest is as ever', async () => {
    const db = await createDatabase('war'), s = await start(db, ENV), hero = await createHero(s.api), b = await play(s.url, hero);
    await b.waitFor('the first word', () => b.messages.some((m) => m.t === 'war' && m.full), 40_000);
    expect(holds(b).size).toBe(0);
    hold(b, 'free', 'pennygate'); hold(b, 'free', 'wool_gate');
    await b.waitFor('two free holds', () => holds(b).get('pennygate')?.owner === 'free' && holds(b).get('wool_gate')?.owner === 'free', 40_000);
    hold(b, 'march', 'wool_gate');
    await b.waitFor('a war party', () => marches(b).some((m) => m.to === 'wool_gate' && m.men > 0), 40_000);
    const party = marches(b)[0]!;
    await until('all of it in the database', async () => (await sql(db, 'select id from war_marches')).length === 1 && (await sql(db, "select id from war_holds where owner = 'free'")).length === 2, 20_000);
    s.child.process.kill('SIGKILL'); await s.child.exited;

    const again = await start(db, ENV), c = await play(again.url, hero);
    await c.waitFor('the same war', () => holds(c).get('pennygate')?.owner === 'free' && marches(c).some((m) => m.id === party.id), 40_000);
    expect(holds(c).get('wool_gate')).toMatchObject({ owner: 'free' }); expect(holds(c).has('fort_ledger')).toBe(false);
    expect(marches(c)[0]).toMatchObject({ from: party.from, to: 'wool_gate', men: party.men });
    const [row] = await sql<{ back_at: number | null; since: number }>(db, "select back_at, since from war_holds where id = 'pennygate'");
    expect(row!.back_at).toBeGreaterThan(row!.since);
    hold(c, 'lose', 'pennygate');
    await c.waitFor('it is theirs again', () => holds(c).get('pennygate')?.owner === 'host', 40_000);
    again.child.process.kill('SIGTERM'); await again.child.exited;
    expect((await sql<{ owner: string }>(db, "select owner from war_holds where id = 'pennygate'"))[0]!.owner).toBe('host');
  }, 300_000);

  it('rows that make no sense are put aside, and the rest is loaded', async () => {
    const db = await createDatabase('warbad'), first = await open(db); await first.close();
    await sql(db, `insert into war_holds (id, owner, strength, held, since, back_at, tries) values ('pennygate', 'free', 2, 0, 5, 9000, 1), ('atlantis', 'free', 1, 0, 5, null, 0)`);
    await sql(db, `insert into war_marches (id, source, target, gone, strength, men) values ('war:pennygate:1', 'fort_ledger', 'pennygate', 40, 2, '["host:levy","host:pike"]'), ('war:pennygate:2', 'fort_ledger', 'pennygate', 40, 2, '["nobody"]'), ('war:x:3', 'nowhere', 'pennygate', 1, 2, '["host:levy"]')`);
    const r = await open(db);
    try {
      const { war } = (await r.p.world.load())!;
      expect(war!.holds).toEqual([{ id: 'pennygate', owner: 'free', strength: 2, held: 0, since: 5, backAt: 9000, tries: 1 }]);
      expect(war!.marches).toEqual([{ id: 'war:pennygate:1', from: 'fort_ledger', to: 'pennygate', s: 40, strength: 2, men: ['host:levy', 'host:pike'] }]);
    } finally { await r.close(); }
    expect((await sql(db, 'select source from quarantine')).map((q: any) => q.source).sort()).toEqual(['war_holds', 'war_marches', 'war_marches']);
  }, 60_000);
});
