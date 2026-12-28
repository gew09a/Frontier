import { describe, expect, it } from 'vitest';
import { CLASS_IDS, DUNGEONS, DUNGEON_IDS, DUNGEON_MAX_PLAYERS, ENEMIES, RARITIES, SPOILS_BY_SIZE, addSpoils, itemStrength, membersFor, mulberry32, noSpoils, rollLoot, spoilsOfRun, spoilsTable, spoilsWords, spoilsWorth, wonBy, type ClassId, type DungeonDef, type DungeonLoot, type SpoilsWorth } from '../src/index.ts';

/** Nobody may be better off with fewer: not in the mean, not by the piece, and not in the best there can be. For every dungeon there is and will be. */
const SIZES = Array.from({ length: DUNGEON_MAX_PLAYERS }, (_, i) => i + 1), LARGER = SIZES.slice(1);
const atLeast = (w: SpoilsWorth, from: 'uncommon' | 'rare' | 'epic'): number => RARITIES.slice(RARITIES.indexOf(from)).reduce((s, r) => s + w.by[r], 0);
/** Everything in a dungeon that gives anything, how often there is one of it for so many, and at which level. */
function sources(def: DungeonDef, size: number): { id: string; loot: DungeonLoot; level: number; times: number }[] {
  const out = new Map<string, { id: string; loot: DungeonLoot; level: number; times: number }>(), add = (id: string, level: number): void => { const key = `${id}@${level}`, s = out.get(key); if (s) s.times++; else out.set(key, { id, loot: def.loot[id]!, level, times: 1 }); };
  for (const p of def.packs) for (const m of membersFor(p, size)) if (def.loot[ENEMIES[m.enemy].loot]) add(ENEMIES[m.enemy].loot, m.level ?? ENEMIES[m.enemy].level);
  for (const id of [...def.bosses.map((b) => b.loot), ...def.fixtures.flatMap((f) => (f.loot ? [f.loot] : []))]) add(id, def.loot[id]!.level);
  return [...out.values()];
}

describe('what a dungeon gives, by how many have earned it', () => {
  it('no line of the table is worse than the one before it', () => {
    for (const [kind, rows] of Object.entries(SPOILS_BY_SIZE)) {
      expect(rows, kind).toHaveLength(DUNGEON_MAX_PLAYERS);
      for (const r of rows) { expect(Object.values(r.rarity).reduce((a, b) => a + b, 0), kind).toBeCloseTo(1, 6); for (const c of [r.named, r.prize]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThanOrEqual(1); } }
      LARGER.forEach((n) => { const a = rows[n - 2]!, b = rows[n - 1]!; for (const k of ['named', 'prize', 'pieces', 'ilvl'] as const) expect(b[k], `${kind} for ${n}: ${k}`).toBeGreaterThanOrEqual(a[k]); });
    }
  });
  it('worked out: every boss and every box, and the whole run, for everybody', () => {
    for (const id of DUNGEON_IDS) for (const c of CLASS_IDS) {
      const def = DUNGEONS[id];
      for (const [name, l] of Object.entries(def.loot)) if (!l.sure) for (const n of LARGER) {
        const less = spoilsWorth(spoilsTable(l, n - 1), l.level || 12, c), more = spoilsWorth(spoilsTable(l, n), l.level || 12, c), what = `${name}, ${c}, ${n} against ${n - 1}`;
        expect(more.strength, what).toBeGreaterThan(less.strength);
        expect(more.strength / more.pieces, what).toBeGreaterThan(less.strength / less.pieces);
        expect(more.pieces, what).toBeGreaterThanOrEqual(less.pieces - 1e-9);
        for (const r of ['uncommon', 'rare', 'epic'] as const) expect(atLeast(more, r) / more.pieces, `${what}: ${r}`).toBeGreaterThanOrEqual(atLeast(less, r) / less.pieces - 1e-9);
        expect(more.best, what).toBeGreaterThanOrEqual(less.best);
      }
      const runs = SIZES.map((n) => spoilsOfRun(def, n, c)), [alone, five] = [runs[0]!, runs.at(-1)!];
      LARGER.forEach((n) => { const a = runs[n - 2]!, b = runs[n - 1]!; expect(b.strength / b.pieces, `${c}, a piece for ${n}`).toBeGreaterThan(a.strength / a.pieces); expect(b.pieces).toBeGreaterThan(a.pieces); for (const r of ['uncommon', 'rare', 'epic'] as const) expect(atLeast(b, r)).toBeGreaterThanOrEqual(atLeast(a, r)); });
      // Clearly, and not by a hair.
      expect(alone.by.epic + alone.by.legendary).toBe(0);
      expect(five.by.epic).toBeGreaterThan(2);
      expect(five.best).toBeGreaterThan(alone.best * 1.25);
      expect(five.by.rare).toBeGreaterThan(alone.by.rare * 5);
      expect(five.strength).toBeGreaterThan(alone.strength * 2);
      // And yet not for nothing.
      expect(alone.by.rare).toBeGreaterThan(1);
      expect(alone.pieces).toBeGreaterThan(15);
    }
  });
  it('rolled thousands of times it comes to the same', () => {
    let uid = 0;
    for (const id of DUNGEON_IDS) for (const c of CLASS_IDS as readonly ClassId[]) {
      const def = DUNGEONS[id], runs = SIZES.map((n) => {
        const out = noSpoils();
        for (const s of sources(def, n)) {
          const table = spoilsTable(s.loot, n), rng = mulberry32(n * 7919 + s.level), got = noSpoils(), rolls = s.loot.kind === 'pack' ? 3000 : 3500;
          for (let i = 0; i < rolls; i++) for (const item of rollLoot(table, { level: s.level, classId: c, rng, uid: () => `u${uid++}` })) {
            const strength = itemStrength(item);
            got.pieces++; got.by[item.rarity]++; got.strength += strength;
            if (strength > got.best) { got.best = strength; got.bestRarity = item.rarity; }
          }
          const mean = noSpoils(), sure = spoilsWorth(table, s.level, c);
          addSpoils(mean, got, 1 / rolls); mean.best = got.best;
          expect(mean.pieces / sure.pieces, `${s.id} for ${n}: pieces`).toBeCloseTo(1, 0.8);
          expect(mean.strength / sure.strength, `${s.id} for ${n}: strength`).toBeCloseTo(1, 0.8);
          expect(got.best, `${s.id} for ${n}: the best`).toBeLessThanOrEqual(sure.best + 1e-9);
          addSpoils(out, mean, s.times);
        }
        return out;
      });
      LARGER.forEach((n) => { const a = runs[n - 2]!, b = runs[n - 1]!; expect(b.strength, `${c}: ${n} against ${n - 1}`).toBeGreaterThan(a.strength); expect(b.strength / b.pieces).toBeGreaterThan(a.strength / a.pieces); expect(atLeast(b, 'rare')).toBeGreaterThan(atLeast(a, 'rare')); expect(b.best).toBeGreaterThanOrEqual(a.best); });
      expect(runs[0]!.by.epic).toBe(0);
    }
  }, 300_000);
  it('every chest belongs to a fight, and every size has its words', () => {
    for (const id of DUNGEON_IDS) for (const f of DUNGEONS[id].fixtures) if (f.kind === 'chest') expect(wonBy(f), f.id).not.toBeNull();
    expect(wonBy({ needs: 'use:lever+boss:abbot:down' })).toEqual({ kind: 'boss', id: 'abbot' });
    expect(wonBy({ waits: 'pool:bell:low' })).toBeNull();
    for (const n of SIZES) { expect(spoilsWords(n)).toMatch(/ive/); expect(spoilsWords(n).length).toBeLessThan(70); }
    expect(new Set(SIZES.map(spoilsWords)).size).toBe(SIZES.length);
  });
});
