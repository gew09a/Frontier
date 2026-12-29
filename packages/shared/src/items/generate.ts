import { grownStats } from '../frontline/gear/grown.ts';
import { BASE_LEVEL } from '../frontline/gear/scale.ts';
import { AT_HOME } from '../which.ts';
import type { ClassId } from '../data/types.ts';
import type { Rng } from '../rng.ts';
import { ITEM_BASES, madeFor, usableBy, BASE_LIST } from './bases.ts';
import { CLOAK_ARMOR, PER_POINT, SHIELD_ARMOR, SUIT_ARMOR, SUIT_SHARE, bulkOf, itemPoints, levelNeeded } from './budget.ts';
import { COUNTRY_COLOURS, PALETTES, STYLES, weaponStyle, bandOf, familiesOf, lookKey, type Band } from './looks.ts';
import { nameOf } from './names.ts';
import { PLAIN_SHARES, WEAPON_POWER, isArm, makerOf, profilesFor, sharesFor, type ProfileId, PROFILES, type Shares } from './profiles.ts';
import { GEAR_SLOTS, type ArmorClass, type ArmorSlot, type Bind, type GearRole, type GearSlot, type ItemBase, type ItemInstance, type ItemStats, type Rarity } from './types.ts';

/** Making items. Pure: the same dice make the same item, on both sides of the wire. */

export interface RollOptions {
  /** Made with this class in mind. Left out: whoever can use it. */
  classId?: ClassId;
  role?: GearRole;
  profile?: ProfileId;
  /** One of PALETTES, so that things which belong together look it. Ignored where the style does not come in it. */
  palette?: string;
  bind?: Bind;
}

const one = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;
/** No two things are quite the same. */
const SPREAD = 0.05;

export function rollItem(baseId: string, ilvl: number, rarity: Rarity, rng: Rng, uid: string, o: RollOptions = {}): ItemInstance {
  const base = Object.hasOwn(ITEM_BASES, baseId) ? ITEM_BASES[baseId]! : undefined;
  if (!base) throw new Error(`unknown item base ${baseId}`);
  const level = Math.max(1, Math.round(ilvl)), die = rng(), named = o.profile ? PROFILES[o.profile] : one(profilesFor(base, o.classId ?? null, o.role), () => die);
  const profile = rarity === 'common' ? null : named, better = rarity === 'epic' || rarity === 'legendary';
  const band = Math.min(5, bandOf(level) + (better ? 1 : 0)) as Band;
  const quality = 1 - SPREAD + rng() * SPREAD * 2, name = nameOf(base, bandOf(level), rarity, profile, rng), look = lookOf(base, band, level, rarity, rng, o.palette);
  return {
    uid, base: baseId, name, slot: base.slot, rarity, ilvl: level, req: levelNeeded(level, rarity),
    stats: statsOf(base, level, rarity, profile ? sharesFor(profile, makerOf(base, o.classId)) : plainShares(base, o.classId), quality, rng()), look, bind: o.bind ?? (rarity === 'common' ? 'none' : 'equip'),
    ...(o.bind === 'pickup' ? { bound: true } : {}),
  };
}

const plainShares = (base: ItemBase, c?: ClassId): Shares => PLAIN_SHARES[c ?? (base.classes?.length === 1 ? base.classes[0]! : base.armor === 'leather' ? 'ranger' : 'anyone')];

/**
 * Whole numbers whose worth adds up to the budget as nearly as whole numbers can: what power leaves over goes into health.
 * `crumb`, from 0 to 1, decides about the fractions. A ring of level 3 is worth a third of a point of power, so every third
 * one has a point. Always rounding the same way would take nearly all power off low-level gear and turn it into health.
 */
export function statsOf(base: ItemBase, ilvl: number, rarity: Rarity, shares: Shares, quality = 1, crumb = 0.5): ItemStats {
  if (!AT_HOME) return overThere(base, ilvl, rarity, shares, quality, crumb);
  const points = itemPoints(base.slot, ilvl, rarity) * quality, out: ItemStats = {}, s: Record<string, number> = { ...shares };
  if (isArm(base.slot) && (s.power ?? 0) < WEAPON_POWER) {
    const rest = 1 - (s.power ?? 0), k = (1 - WEAPON_POWER) / rest;
    for (const id of Object.keys(s)) s[id] = s[id]! * k;
    s.power = WEAPON_POWER;
  }
  const armor = armorOf(base, ilvl, rarity) * quality;
  if (armor > 0) out.armor = Math.max(1, Math.round(armor));
  let left = points;
  for (const id of ['crit', 'haste', 'guard', 'spirit', 'power'] as const) {
    const share = s[id];
    if (!share) continue;
    const v = Math.min(Math.floor(points * share * PER_POINT[id] + crumb), Math.floor(left * PER_POINT[id] + 0.5));
    if (v <= 0) continue;
    out[id] = v;
    left -= v / PER_POINT[id];
  }
  const hp = Math.round(left * PER_POINT.hp);
  // Something with no health in its profile may still have a crumb left over. A crumb is not a stat.
  if (hp > 0 && (s.hp || !out.power)) out.hp = hp;
  return out;
}

/** The second world: every thing begins as the crude one and only ever gains (frontline/gear/grown.ts). Below that there is nothing but rags. */
export function overThere(base: ItemBase, ilvl: number, rarity: Rarity, shares: Shares | ((strength: number) => Shares), quality = 1, crumb = 0.5): ItemStats {
  const armor = armorOf(base, ilvl, rarity) * (ilvl > BASE_LEVEL ? quality : 1), out = grownStats(base, ilvl, shares, quality, crumb), rags = ilvl < BASE_LEVEL ? itemPoints(base.slot, ilvl, rarity) / itemPoints(base.slot, BASE_LEVEL, rarity) : 1;
  if (rags < 1) for (const k of ['power', 'hp'] as const) out[k] = Math.round(out[k]! * rags);
  return armor > 0 ? { armor: Math.max(1, Math.round(armor)), ...out } : out;
}

function armorOf(b: ItemBase, ilvl: number, rarity: Rarity): number {
  const per = b.armor ? SUIT_ARMOR[b.armor] * SUIT_SHARE[b.slot as ArmorSlot] : b.slot === 'back' ? CLOAK_ARMOR : b.weapon === 'shield' ? SHIELD_ARMOR : 0;
  return per * bulkOf(ilvl, rarity);
}

const SHADES: Readonly<Record<Rarity, readonly [from: number, to: number]>> = { common: [0, 0.6], uncommon: [0.15, 0.85], rare: [0.4, 1], epic: [0.55, 1], legendary: [0.55, 1] };
/** This often a thing is in the colours of the country it comes from. */
const LOCAL = 0.75;
const localColour = (all: readonly string[], ilvl: number): string | undefined => { let c = COUNTRY_COLOURS[0]![1]; for (const [from, p] of COUNTRY_COLOURS) if (ilvl >= from) c = p; return c.find((p) => all.includes(p)); };
function lookOf(b: ItemBase, band: Band, ilvl: number, rarity: Rarity, rng: Rng, palette?: string): string {
  const style = b.weapon ? weaponStyle(b, band) : b.armor ? familiesOf(b.armor)[band]! : b.slot === 'back' ? familiesOf('cloak')[band]! : STYLES.jewel!;
  const all = style.palettes, die = rng();
  // Plainest first in every list: the better the thing, the further down one looks.
  const [from, to] = SHADES[rarity], local = b.armor || b.weapon || b.slot === 'back' ? localColour(all, ilvl) : undefined, any = all[Math.min(all.length - 1, Math.floor((from + die * (to - from)) * all.length))]!;
  // The same number of dice whether there is such a colour or not.
  const near = rng() < LOCAL, rolled = local && near ? local : any;
  return lookKey(b.slot, style.id, palette && Object.hasOwn(PALETTES, palette) && all.includes(palette) ? palette : rolled);
}

// ── Choosing what to make ───────────────────────────────────────────────────────

/** Bases by place, for a class: what it was made for first, or everything it can use. */
export const basesFor = (c: ClassId, everything = false): readonly ItemBase[] => (everything ? BASE_LIST.filter((b) => usableBy(b, c)) : BASE_LIST.filter((b) => madeFor(b, c)));

export const fits = (b: ItemBase, place: GearSlot): boolean => {
  if (b.slot === 'finger') return place === 'finger1' || place === 'finger2';
  if (b.slot === 'trinket') return place === 'trinket1' || place === 'trinket2';
  return b.slot === 'twohand' ? place === 'mainhand' : b.slot === place;
};

export interface SetOptions { role?: GearRole; armor?: ArmorClass; palette?: string; /** Greatsword and staff instead of sword and shield. */ twoHanded?: boolean }
/** One thing for every place, all of a level and a rarity. For tests, balance labs, merchants of far countries, and the dev command. */
export function fullSet(c: ClassId, ilvl: number, rarity: Rarity, rng: Rng, uid: (place: GearSlot) => string, o: SetOptions = {}): Record<GearSlot, ItemInstance | null> {
  const role = o.role ?? 'damage', two = o.twoHanded ?? (c !== 'ranger' && role !== 'tank'), out = {} as Record<GearSlot, ItemInstance | null>;
  const pool = BASE_LIST.filter((b) => (o.armor && b.armor ? b.armor === o.armor && usableBy(b, c) : madeFor(b, c)));
  for (const place of GEAR_SLOTS) {
    const can = pool.filter((b) => fits(b, place) && (place !== 'mainhand' || (b.slot === 'twohand') === two) && (b.slot !== 'offhand' || (!two && !(c === 'warrior' && (b.weapon === 'shield') !== (role === 'tank')))));
    out[place] = can.length === 0 ? null : rollItem(one(can, rng).id, ilvl, rarity, rng, uid(place), { classId: c, role, ...(o.palette ? { palette: o.palette } : {}) });
  }
  return out;
}
