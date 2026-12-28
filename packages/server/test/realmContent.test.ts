import { BOOKS, CLASS_IDS, contSites, freshPlan, packPlan, settleRealm, siteName, unbaked, waystoneAt, waystoneSites, written, ENEMIES, PEOPLE, PLACES, TALES, THINGS, VENDORS, WORLD_ABILITIES, canEquip, censusOf, checkRegion, regionAt, regionOf, contRoads, planOf, placeAt, realmCell, cellOf, taleGifts, talesOf, vendorGear, type VendorId } from '@frontier/shared';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { unpackPlan, type BakedPlan } from '../../shared/src/realm/bake.ts';
import { installRealLand } from '../src/world/land.ts';
import '../src/world/realm/pieces/index.ts';
import { lays } from '../src/world/realm/pieces/lay.ts';

/** Every region that is in BOOKS has to be something one can play from one end to the other. */
beforeAll(() => { installRealLand(); });

describe('the plans of all regions', () => {
  it('are baked for the land and the books as they are now: npx tsx scripts/realm/bake.ts', () => {
    expect(unbaked(BOOKS)).toEqual([]);
    // The key knows the land and the books, but not the code that lays out: whoever changes that raises PLAN_VERSION.
    const first = BOOKS[0]!, file = readFileSync(new URL(`../../shared/assets/realm/${first.id}.json`, import.meta.url), 'utf8');
    expect(written(packPlan(freshPlan(first))) === file, 'layout code has changed: raise PLAN_VERSION in realm/bake.ts, and bake').toBe(true);
    // Seventeen seconds of work; five times that where three others work beside it.
  }, 240_000);
  it('put the same walls in front of a browser as in front of the server, in a few kilobytes each', () => {
    let bytes = 0;
    for (const book of BOOKS) {
      const web = readFileSync(new URL(`../../shared/assets/realm/web/${book.id}.bin`, import.meta.url)), there = unpackPlan(JSON.parse(inflateSync(web).toString()) as BakedPlan, book), here = planOf(book.id)!;
      bytes += web.length;
      expect(there.structures, book.id).toEqual(here.structures); expect(there.clearings, book.id).toEqual(here.clearings);
      expect(there.people).toEqual(here.people); expect(there.sites).toEqual(here.sites); expect(there.stones).toEqual(here.stones);
      for (const [id, p] of here.places) { const o = there.places.get(id)!; expect(o.outline).toEqual(p.outline); expect(o.hub?.structures.length).toBe(p.hub?.structures.length); expect(o.hub?.doors.size).toBe(p.hub?.doors.size); expect(o.hub?.lanes).toEqual(p.hub?.lanes); }
      expect(there.spawns).toEqual([]);
    }
    // Six to twelve thousand pieces a country where its places are laid out in full (grounds.ts): eight to ten bytes each. The middles of thirteen countries (hearts.ts) are some eighty pieces for each of 226 places: four thousand bytes a country more.
    expect(bytes / BOOKS.length).toBeLessThan(108_000);
  });
  it('have one waystone to a place', () => {
    settleRealm();
    // Where a region is written. Two harbours of Skerrow lie 14 m apart in the land itself: for whoever opens Skerrow.
    const stones = waystoneSites().filter((s) => BOOKS.some((b) => b.id === s.region)).map((s) => ({ name: siteName(s), ...waystoneAt(s) }));
    expect(contSites().length).toBeGreaterThan(50);
    stones.forEach((a, i) => { for (const b of stones.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name} and ${b.name}`).toBeGreaterThan(40); });
  });
  it('come with the spots at which one is met on the ways, so that no start of the world has to look for them: the same script', () => {
    // After the walls above: once the realm is settled, houses have signs that no file knows.
    settleRealm(); expect(lays().length).toBeGreaterThan(1);
    expect(lays().filter((l) => !l.holds()).map((l) => l.region)).toEqual([]);
    // Who lives in the open country is not in the key: whoever changes that, or how lay.ts chooses, raises LAID_VERSION there.
    for (const l of lays()) expect(JSON.parse(readFileSync(l.file, 'utf8')), `${l.region}: raise LAID_VERSION in pieces/lay.ts, and bake`).toEqual(l.fresh());
  }, 240_000);
});

describe.each(BOOKS.map((b) => [b.id, b] as const))('%s', (_id, book) => {
  it('counts only its own enemies, however far a neighbour reaches into its corner of the map', () => {
    const owner = (s: { enemy: string; x: number; z: number }): string | null => regionOf(s.enemy) ?? regionAt(s.x, s.z), mine = censusOf(book), all = censusOf(book, true);
    expect(mine.length).toBeGreaterThan(0);
    for (const s of mine) expect(owner(s), `${s.enemy} at ${Math.round(s.x)}, ${Math.round(s.z)}`).toBe(book.id);
    expect(mine.length).toBe(all.filter((s) => owner(s) === book.id).length);
  });

  it('is complete, reachable, readable and fair', () => {
    const r = checkRegion(book, { finished: true });
    expect(r.errors).toEqual([]);
  });
  it('is in every table under its own name', () => {
    for (const id of Object.keys(book.enemies)) expect(ENEMIES[id as keyof typeof ENEMIES], id).toBeDefined();
    for (const id of Object.keys(book.things)) { expect(THINGS[id as keyof typeof THINGS], id).toBeDefined(); expect(WORLD_ABILITIES[`use_${id}` as keyof typeof WORLD_ABILITIES], id).toBeDefined(); }
    for (const id of Object.keys(book.people)) { const p = PEOPLE[id as keyof typeof PEOPLE]; expect(Number.isFinite(p.x) && Number.isFinite(p.z), id).toBe(true); expect(PLACES[p.area].region).toBe(book.id); }
    for (const t of book.tales) { expect(TALES[t.id]).toBe(t); expect(talesOf(t.giver)).toContain(t); expect(t.id.length, t.id).toBeLessThanOrEqual(48); }
  });
  it('pays things its class can wear', () => {
    for (const c of CLASS_IDS) { for (const t of book.tales) for (const g of taleGifts(t, c)) expect(canEquip(g, c), `${t.id} for a ${c}`).toBe(true); for (const v of Object.keys(book.vendors) as VendorId[]) { expect(VENDORS[v]).toBeDefined(); for (const g of vendorGear(v, c)) expect(canEquip(g, c)).toBe(true); } }
  });
  // On the border a cell holds what belongs to the neighbour as well.
  it('gives the same place twice, cell by cell, and loses nothing on the way', () => {
    const plan = planOf(book.id)!, seen = { people: 0, things: 0, named: 0 };
    const cells = new Set([...plan.people.values(), ...plan.things, ...plan.spawns].map((p) => `${cellOf(p.x)},${cellOf(p.z)}`));
    for (const k of cells) { const [x, z] = k.split(',').map(Number) as [number, number], c = realmCell(x, z), own = (id: string): boolean => id.startsWith(`${book.id}:`); seen.people += c.people.filter(own).length; seen.things += c.things.filter((o) => own(o.id)).length; seen.named += c.spawns.filter((s) => s.named && own(s.enemy)).length; }
    expect(seen.people).toBe(plan.people.size); expect(seen.things).toBe(plan.things.length); expect(seen.named).toBe(plan.spawns.filter((s) => s.named).length);
    for (const p of plan.places.values()) expect(placeAt('continent', p.outline.x, p.outline.z), p.row.id).toBe(p.row.id);
    expect(contRoads().length).toBeGreaterThan(0);
  });
});
