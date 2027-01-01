import { resolveField, type FieldDef } from '@frontier/shared';
import { round2, round3 } from '../entities.ts';
import { emitAt, type Zone } from '../zone.ts';
import { applyEffects, launch } from './effects.ts';
import type { Attacker, Field, Payload } from './model.ts';
import { gathers, inCircle } from './rules.ts';

/** Ground that burns, freezes, heals, or bites whoever steps on it. */

const payloads = new WeakMap<FieldDef, Map<string, Payload>>();
function payloadFor(def: FieldDef, abil: string | null, finale = false): Payload {
  let mine = payloads.get(def);
  if (!mine) payloads.set(def, mine = new Map());
  const key = `${abil}${finale ? '!' : ''}`;
  let p = mine.get(key);
  if (!p) mine.set(key, p = { abil, school: def.school, effects: finale ? def.finale! : def.effects, kind: 'direct' });
  return p;
}

/** At most one trap or patch of the same kind per owner: a new one takes the place of the old. */
export function placeField(zone: Zone, by: Attacker, id: string, abil: string | null, x: number, z: number, y?: number): void {
  const def = resolveField(id, by.build, abil);
  for (const old of zone.fields.filter((f) => f.by.id === by.id && f.def.id === id)) endField(zone, old, false);
  const f: Field = { id: zone.nextId(), def, by, abil, payload: payloadFor(def, abil), x, z, ...(y === undefined ? {} : { y }), nextAt: zone.now + (def.trap?.armMs ?? def.everyMs), end: zone.now + def.ms };
  zone.fields.push(f);
  emitAt(zone, { e: 'field', id: f.id, src: by.id, field: id, x: round3(x), z: round3(z), r: def.r, start: round2(zone.now), end: round2(f.end) }, x, z);
}

export function endField(zone: Zone, f: Field, sprung: boolean): void {
  zone.fields = zone.fields.filter((o) => o !== f);
  emitAt(zone, { e: 'fieldStop', id: f.id, sprung }, f.x, f.z);
}

export function runFields(zone: Zone): void {
  if (zone.fields.length === 0) return;
  for (const f of [...zone.fields]) {
    const side = gathers(zone, f.by, f.def.for === 'allies', f.def.for === 'allies' ? 'player' : 'enemy');
    while (f.nextAt <= zone.now && f.nextAt <= f.end) {
      f.nextAt += f.def.everyMs;
      const inside = inCircle(zone, side, f.x, f.z, f.def.r, f.def.max, f.y).filter((e) => e.state !== 'evade');
      if (inside.length === 0) continue;
      if (f.def.trap) { endField(zone, f, true); applyEffects(zone, f.by, f.payload, inside[0]!); break; }
      for (const e of inside) applyEffects(zone, f.by, f.payload, e);
    }
    if (f.end > zone.now || !zone.fields.includes(f)) continue;
    zone.fields = zone.fields.filter((o) => o !== f);
    if (f.def.finale) launch(zone, { at: zone.now, by: f.by, payload: payloadFor(f.def, f.abil, true), targets: [], zone: { x: f.x, z: f.z, ...(f.y === undefined ? {} : { y: f.y }), r: f.def.r, max: f.def.max } });
  }
}
