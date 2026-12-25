import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  AURAS, BOOKS, ENEMIES, FINDS, FIND_KINDS, FIND_LIST, FIND_REGIONS, FIND_SETS, GOODS, HOLDS, LOOSE, LORE, PEOPLE, REGIONS, SPOTS, WADE, cellGround, choicesOf, contSlope, depthAt, edgeAt, findCell, findGear, findsOf, givesGear, heartOf, outOf, piecesAt, planOf, regionAt, misfitOf, standOf, takenName, uglyIn, waterAt,
  type FindDef, type FindEffect, type FindText, type RegionId,
} from '@frontier/shared';
import { findsFrom } from '../src/db/tales.ts';
import { installRealLand } from '../src/world/land.ts';
import { counts, reachOf, thereAlready } from '../../../scripts/finds/ground.ts';
import { playFind, slayAt } from './findPlay.ts';
import { walker, type Walker } from './findWorld.ts';

beforeAll(() => { installRealLand(); });
const all = (f: FindText): FindEffect[] => { const deep = (l: readonly FindEffect[]): FindEffect[] => l.flatMap((e) => [e, ...(e.t === 'foes' ? deep(e.then ?? []) : e.t === 'luck' ? e.of.flatMap((o) => deep(o.gives)) : [])]); return [...deep(f.gives ?? []), ...(f.choices ?? []).flatMap((c) => deep(c.gives))]; };

describe('what is written on finds', () => {
  it('reads as it should, and names only what there is', () => {
    const wrong: string[] = [], check = (where: string, text: string | undefined, most: number): void => { if (text === undefined) return; const bad = uglyIn(text) ?? takenName(text); if (bad) wrong.push(`${where}: ${bad}: ${text.slice(0, 60)}`); if (text.length > most) wrong.push(`${where}: ${text.length} letters, ${most} at most: ${text.slice(0, 40)}`); if (/[a-z]\s*$/.test(text) && most > 60) wrong.push(`${where}: no end to it: ${text.slice(-40)}`); };
    for (const region of FIND_REGIONS) {
      const l = LORE[region]!, texts = Object.entries(l.texts).flatMap(([k, list]) => list!.map((t, i) => [`${region} ${k} ${i + 1}`, t] as const));
      for (const [where, t] of [...texts, ...findsOf(region).filter((f) => !f.set && !l.texts[f.kind]).map((f) => [f.id, f.text] as const)]) {
        check(where, t.name, 34); check(where, t.text, 520); check(where, t.says, 420); check(where, t.after, 240); check(where, t.kin?.word, 520); check(where, t.who?.name, 34); check(where, t.who?.title, 40);
        for (const c of t.choices ?? []) { check(where, c.text, 58); if (c.says) check(where, c.says, 420); check(where, c.note, 60); for (const g of Object.keys(c.costs?.goods ?? {})) if (!GOODS[g]) wrong.push(`${where}: no good called ${g}`); }
        if (t.kin && !PEOPLE[t.kin.who]) wrong.push(`${where}: nobody is called ${t.kin.who}`);
        if (t.foe && !ENEMIES[t.foe]) wrong.push(`${where}: no enemy called ${t.foe}`);
        for (const e of all(t)) { if (e.t === 'goods' && e.good !== '@bees' && !GOODS[e.good]) wrong.push(`${where}: no good called ${e.good}`); if (e.t === 'aura' && !AURAS[e.aura]) wrong.push(`${where}: no aura called ${e.aura}`); if (e.t === 'foes') { check(where, e.after, 420); for (const w of e.who) if (!w.startsWith('@') && !ENEMIES[w as keyof typeof ENEMIES]) wrong.push(`${where}: no enemy called ${w}`); } if (e.t === 'luck') for (const o of e.of) if (o.says) check(where, o.says, 300); }
      }
      for (const s of l.sets) { check(s.id, s.name, 34); check(s.id, s.blurb, 320); check(s.id, s.whole, 420); for (const p of s.parts) check(s.id, p, 420); }
      for (const b of l.boons) if (!AURAS[b]) wrong.push(`${region}: no aura called ${b}`);
      for (const [name, b] of Object.entries(l.beasts)) for (const a of ENEMIES[`${region}:f_${name}` as keyof typeof ENEMIES].abilities) if (!a) wrong.push(`${region} ${name}: ${b.name}`);
    }
    expect(wrong).toEqual([]);
  });
  it('every set has a place for each of its parts, once', () => {
    for (const s of Object.values(FIND_SETS)) expect(s.members.map((m) => m.set!.part), s.id).toEqual(s.parts.map((_, i) => i));
  });
  it('ids are one of a kind, and every map leads to a hole of its own', () => {
    expect(new Set(FIND_LIST.map((f) => f.id)).size).toBe(FIND_LIST.length);
    for (const f of FIND_LIST.filter((x) => x.kind === 'chart' || x.kind === 'cache')) { const to = f.link && FINDS[f.link]; expect(to && to.link, f.id).toBe(f.id); }
  });
  it('every place with a heart has something to do in the middle of it, and stands where the place says', () => {
    for (const b of BOOKS) {
      const p = planOf(b.id)!, mine = findsOf(b.id).filter((f) => f.kind === 'heart'), hearts = Object.entries(b.draft.areas).filter(([, a]) => a.heart).map(([n]) => n);
      expect(mine.map((f) => f.text.place!).sort(), b.id).toEqual([...hearts].sort());
      for (const f of mine) { const h = p.hearts.find((o) => o.area === `${b.id}:${f.text.place}`)!; expect(Math.hypot(h.x - f.x, h.z - f.z), `${f.id}: run scripts/finds/lay.ts`).toBeLessThan(0.2); expect(f.text.choices!.length, f.id).toBeGreaterThan(1); }
    }
  });
  it('every basket hangs on a line with another at its end', () => {
    const ropes = FIND_LIST.filter((f) => f.kind === 'rope');
    expect(ropes.length).toBeGreaterThan(1);
    for (const f of ropes) { const to = f.link && FINDS[f.link]; expect(to && to.kind === 'rope' && to.link, f.id).toBe(f.id); expect(choicesOf(f).some((c) => c.open && c.gives.some((e) => e.t === 'across')), f.id).toBe(true); }
  });
  it('whoever is told to look for a pole finds something tall', () => {
    // A notice stands by the road, and a ribbon tree is what it is.
    const TALL = new Set(['f_pennant', 'war_banner', 'f_ribbons', 'f_notice']), without = new Set<string>();
    for (const f of FIND_LIST) if (FIND_KINDS[f.kind].sign === 'pennant' && !piecesAt(f).some((s) => TALL.has(s.kind))) without.add(f.kind === 'raft' ? f.kind : f.id);
    without.delete('raft');
    expect([...without]).toEqual([]);
  });
  it('there is a piece of gear for every class wherever one is promised', () => {
    for (const f of FIND_LIST) for (const e of all(f.text)) if (e.t === 'gear') for (const c of ['warrior', 'mage', 'ranger'] as const) expect(findGear(f, e, c), `${f.id} ${c}`).not.toBeNull();
    expect(givesGear([{ t: 'luck', of: [{ w: 1, says: '', gives: [{ t: 'gear', rarity: 'rare' }] }] }])).toBe(true);
  });
});

describe.each(FIND_REGIONS)('the finds of %s', (region) => {
  const list = (): readonly FindDef[] => findsOf(region);
  it('lie on dry ground one can walk to, and keep away from everybody else', () => {
    const reach = reachOf(region, SPOTS[region]!).any, wrong: string[] = [];
    const places = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].map((p) => heartOf(p.outline))), plans = BOOKS.map((b) => planOf(b.id)!);
    for (const f of list()) {
      const at = standOf(f), wet = depthAt(f.x, f.z);
      if (regionAt(f.x, f.z) !== region) wrong.push(`${f.id}: lies in ${regionAt(f.x, f.z)}`);
      if (f.kind === 'raft' ? wet < 0.2 || wet > WADE : waterAt(f.x, f.z) !== null) wrong.push(`${f.id}: ${wet.toFixed(1)} m of water`);
      if (f.kind === 'fishing' && depthAt(f.x + Math.sin(f.yaw) * 2.9, f.z + Math.cos(f.yaw) * 2.9) < 0.15) wrong.push(`${f.id}: the float lies on dry land`);
      if (f.kind !== 'raft' && !reach(f.x, f.z, 4)) wrong.push(`${f.id}: nobody can walk there`);
      if (f.kind !== 'raft' && contSlope(at.x, at.z, 2) > 0.8) wrong.push(`${f.id}: on a slope of ${contSlope(at.x, at.z, 2).toFixed(2)}`);
      for (const h of HOLDS) if (Math.hypot(h.x - f.x, h.z - f.z) < h.r + 59) wrong.push(`${f.id}: ${Math.round(Math.hypot(h.x - f.x, h.z - f.z) - h.r)} m from ${h.name}`);
      // What there is to do in the middle of a place is not laid by luck, and stands among everything.
      if (f.kind === 'heart') continue;
      for (const o of places) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < o.r * 2 + 60 && d < edgeAt(o, Math.atan2(dx, dz)) + 58) wrong.push(`${f.id}: ${Math.round(d - edgeAt(o, Math.atan2(dx, dz)))} m from the edge of a place`); }
      for (const o of list()) if (o !== f && f.link !== o.id && Math.hypot(o.x - f.x, o.z - f.z) < 60) wrong.push(`${f.id}: on top of ${o.id}`);
      // A river rises where it rises, and that is nobody's.
      for (const p of plans) for (const s of p.structures) if (s.kind !== 'spring_head' && Math.abs(s.x - f.x) < 14 && Math.abs(s.z - f.z) < 14) wrong.push(`${f.id}: between somebody's ${s.kind}`);
    }
    expect(wrong).toEqual([]);
  });
  it('give at least nine tenths of the country a reason within 100 m', () => {
    const there = [...thereAlready(region, true), ...HOLDS.filter((h) => h.region === region).map((h) => ({ x: h.x, z: h.z, r: h.r })), ...list().map((f) => ({ x: f.x, z: f.z, r: 0 }))];
    let n = 0, near = 0;
    // Not the grid they were laid out on: that one is kinder.
    for (let x = -5103; x < 5120; x += 37) for (let z = -5103; z < 5120; z += 37) { if (!counts(x, z, region)) continue; n++; if (there.some((s) => Math.hypot(s.x - x, s.z - z) - s.r < 100)) near++; }
    expect(near / n, `${REGIONS[region].name}: ${Math.round((100 * near) / n)} %`).toBeGreaterThanOrEqual(0.9);
  });
  it('neither hang in the air nor sink into the hill', () => {
    const wrong: string[] = [];
    for (const f of list()) for (const s of piecesAt(f)) { const off = misfitOf(s); if (off > LOOSE) wrong.push(`${f.id}: a corner of the ${s.kind} is ${off.toFixed(2)} m off the ground`); }
    expect(wrong).toEqual([]);
  });
  it('stand free: one can get to the spot, and no tree grows through them', () => {
    const wrong: string[] = [];
    for (const f of list()) {
      const at = standOf(f), before = outOf(f, 0, 0), dist = Math.hypot(at.x - before.x, at.z - before.z);
      if (dist > 4) wrong.push(`${f.id}: stands ${dist.toFixed(1)} m beside itself`);
      const cx = Math.floor(f.x / 64), cz = Math.floor(f.z / 64), trees = [-1, 0, 1].flatMap((i) => [-1, 0, 1].flatMap((k) => cellGround(cx + i, cz + k).scatter));
      for (const s of piecesAt(f)) if (trees.some((t) => Math.hypot(t.x - s.x, t.z - s.z) < t.r + 0.4)) wrong.push(`${f.id}: a tree in the ${s.kind}`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('both sides', () => {
  it('put the same pieces in the same places', async () => {
    const some = FIND_LIST.filter((_, i) => i % 3 === 0), text = (cells: typeof findCell): string => JSON.stringify(some.map((f) => cells(Math.floor(f.x / 64), Math.floor(f.z / 64))));
    const here = text(findCell);
    vi.resetModules();
    const again = await import('@frontier/shared'), server = await import('../src/world/land.ts');
    server.installRealLand();
    expect(again.FINDS).not.toBe(FINDS);
    expect(text(again.findCell)).toBe(here);
  });
  it('know the pieces as walls', () => {
    const f = FIND_LIST.find((x) => x.kind === 'mound')!, s = piecesAt(f).find((x) => x.kind === 'f_mound')!;
    expect(cellGround(Math.floor(s.x / 64), Math.floor(s.z / 64)).colliders.some((c) => c.tag === 'f_mound' && Math.hypot(c.x - s.x, c.z - s.z) < 0.01)).toBe(true);
  });
});

describe('somebody who goes to see', () => {
  it('gets to the other end of the line in a basket, and back again', () => {
    const g = walker(), ropes = FIND_LIST.filter((f) => f.kind === 'rope'), wrong: string[] = [];
    for (const f of ropes) {
      const to = FINDS[f.link!]!, there = outOf(to, 0, 3), before = outOf(f, 0, 1.8);
      g.go(before.x, before.z); g.run(900);
      const e = [...g.zone.npcs.values()].find((o) => o.find?.id === f.id);
      if (!e) { wrong.push(`${f.id}: nothing to press F on`); continue; }
      g.p.hp = g.p.stats.maxHp;
      for (let i = 0; i < 40 && g.p.self.combat; i++) { for (const o of [...g.zone.enemies.values()]) if (o.state !== 'dead' && Math.hypot(o.move.x - f.x, o.move.z - f.z) < 60) slayAt(g, o); g.run(250); }
      g.say({ t: 'interact', id: e.id }); g.run(300);
      g.say({ t: 'find', npc: e.id, pick: choicesOf(f).findIndex((c) => c.gives.some((x) => x.t === 'across')) }); g.run(1500);
      const off = Math.hypot(g.p.move.x - there.x, g.p.move.z - there.z);
      if (off > 4) wrong.push(`${f.id}: ends ${off.toFixed(0)} m from ${to.id}`);
    }
    expect(wrong).toEqual([]);
  }, 120_000);
  const seen = new Map<RegionId, Walker>();
  it.each(FIND_REGIONS)('finds and settles everything there is in %s', (region) => {
    const g = walker(region === 'sallowfen' ? 'mage' : region === 'elderwood' ? 'ranger' : 'warrior'), wrong: string[] = [];
    seen.set(region, g);
    g.p.inv = { ...g.p.inv, coins: 5_000_000, goods: { bread: 40, stew: 40, ...Object.fromEntries(Object.keys(LORE[region]!.goods).map((k) => [k, 20])) } };
    for (const f of findsOf(region)) {
      g.p.inv = { ...g.p.inv, bag: [] };
      // Whoever has dug has read the map before.
      if (f.kind === 'chart' && g.p.finds[f.id] === 2) continue;
      const xp = g.p.self.xp + g.p.level * 1e9, no = playFind(g, f.id);
      if (no) wrong.push(no); else if (g.p.self.xp + g.p.level * 1e9 <= xp && g.p.level < 50) wrong.push(`${f.id}: no experience for it`);
      if (g.zone.faults.length) { wrong.push(`${f.id}: ${String(g.zone.faults[0]!.err)}`); g.zone.faults.length = 0; }
    }
    expect(wrong).toEqual([]);
    for (const s of Object.values(FIND_SETS)) if (s.region === region) expect(g.heard.some((m) => m.t === 'meet' && m.whole === s.id), s.id).toBe(true);
  }, 600_000);

  it('is told by whoever knew the name on a stone, once', () => {
    const g = walker(), f = FIND_LIST.find((x) => x.text.kin && BOOKS.some((b) => PEOPLE[x.text.kin!.who].area.startsWith(b.id)))!, who = PEOPLE[f.text.kin!.who];
    expect(playFind(g, f.id)).toBeNull();
    g.go(who.x + 0.9, who.z + 0.9); g.run(6000);
    const e = [...g.zone.npcs.values()].find((o) => o.person?.id === who.id)!, bag = g.p.inv.bag.length;
    g.say({ t: 'interact', id: e.id });
    expect(g.last('talk')).toMatchObject({ text: f.text.kin!.word });
    expect(g.p.inv.bag.length).toBe(bag + 1); expect(g.p.finds[f.id]).toBe(3);
    g.say({ t: 'interact', id: e.id });
    expect(g.last('talk')!.text).not.toBe(f.text.kin!.word);
  });

  it('cannot dig without the map, open a chest beside its guards, or pay with what they do not have', () => {
    const g = walker(), of = (k: string): FindDef => FIND_LIST.find((x) => x.kind === k && x.region === 'hollowdown')!, at = (f: FindDef): number => { const s = standOf(f); g.go(s.x + Math.sin(f.yaw) * 1.8, s.z + Math.cos(f.yaw) * 1.8); g.run(4000); return [...g.zone.npcs.values()].find((e) => e.find?.id === f.id)!.id; };
    const cache = of('cache');
    g.say({ t: 'interact', id: at(cache) }); g.run(5000);
    expect(g.p.finds[cache.id]).toBe(1); expect(g.last('meet')?.says).toContain('paper');
    const den = of('den');
    g.say({ t: 'interact', id: at(den) }); g.run(4000);
    expect(g.p.finds[den.id]).toBe(1); expect(g.notices.at(-1)).toBe('Not while they are standing there.');
    const pedlar = of('tinker'), dear = choicesOf(pedlar).findIndex((c) => c.costs?.coins);
    const poor = walker(), s = standOf(pedlar);
    poor.go(s.x + 1.2, s.z); poor.run(4000);
    const { id } = [...poor.zone.npcs.values()].find((e) => e.find?.id === pedlar.id)!;
    poor.say({ t: 'interact', id });
    expect(poor.last('meet')?.shut[dear]).toMatch(/costs/);
    poor.say({ t: 'find', npc: id, pick: dear });
    expect(poor.p.inv.bag).toEqual([]); expect(poor.p.finds[`${pedlar.id}#${dear}`]).toBeUndefined();
  });
});

describe('saving', () => {
  it('drops what makes no sense and keeps the rest', () => {
    const f = FIND_LIST[0]!.id;
    expect(findsFrom({ [f]: 2, [`${f}#1`]: 1_900_000_000_000, 'find:nowhere:cairn_1': 1, bad: 1, 'find:x:y': -1, 'find:x:z': 'no' })).toEqual({ [f]: 2, [`${f}#1`]: 1_900_000_000_000, 'find:nowhere:cairn_1': 1 });
    expect(findsFrom(null)).toEqual({}); expect(findsFrom([1])).toEqual({});
  });
});
