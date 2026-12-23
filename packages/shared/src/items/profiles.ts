import type { ClassId } from '../data/types.ts';
import { madeFor } from './bases.ts';
import type { PER_POINT } from './budget.ts';
import type { GearRole, ItemBase, ItemSlot, WeaponType } from './types.ts';

/** What a piece spends its points on, and what that is called. */
export type Shares = Readonly<Partial<Record<keyof typeof PER_POINT, number>>>;
export interface Profile {
  id: ProfileId;
  role: GearRole;
  shares: Shares;
  /** Uncommon things: "Riveted Helm of the Whetstone". */
  suffix: string;
  /** Rare and epic things have a name of their own: "Gravedigger's Helm". */
  rare: readonly string[];
  epic: readonly string[];
}
export type ProfileId = 'quarry' | 'whetstone' | 'westwind' | 'kiln' | 'hail' | 'longroad' | 'threshold' | 'anvil' | 'cairn' | 'lantern' | 'vigil' | 'bellrope';

const list: readonly Profile[] = [
  // ── To hurt things ──
  { id: 'quarry', role: 'damage', shares: { power: 0.55, hp: 0.45 }, suffix: 'of the Quarry', rare: ['Stonebreaker\'s', 'Gallowglass', 'Oxblood', 'Ditchfighter\'s'], epic: ['Giantfeller\'s', 'Rootsplitter', 'Siegemaster\'s'] },
  { id: 'whetstone', role: 'damage', shares: { power: 0.58, crit: 0.27, hp: 0.15 }, suffix: 'of the Whetstone', rare: ['Knifegrinder\'s', 'Cutpurse\'s', 'Redhanded', 'Marksman\'s'], epic: ['Openvein', 'Headsman\'s', 'Thousandcuts'] },
  { id: 'westwind', role: 'damage', shares: { power: 0.55, haste: 0.3, hp: 0.15 }, suffix: 'of the West Wind', rare: ['Courier\'s', 'Galerider', 'Quickhand', 'Weathervane'], epic: ['Stormchaser\'s', 'Tempestborn', 'Skysplit'] },
  { id: 'kiln', role: 'damage', shares: { power: 0.85, hp: 0.15 }, suffix: 'of the Kiln', rare: ['Charburner\'s', 'Furnaceman\'s', 'Brandished', 'Coalwalker\'s'], epic: ['Cinderlord\'s', 'Pyrewright\'s', 'Worldscorch'] },
  { id: 'hail', role: 'damage', shares: { power: 0.36, crit: 0.32, haste: 0.32 }, suffix: 'of Hail', rare: ['Restless', 'Duelist\'s', 'Hornet-Sting', 'Coldfingered'], epic: ['Blizzardcall', 'Swarmlord\'s', 'Knifedancer\'s'] },
  { id: 'longroad', role: 'damage', shares: { hp: 0.7, power: 0.3 }, suffix: 'of the Long Road', rare: ['Pilgrim\'s', 'Oldsoldier\'s', 'Weatherbeaten', 'Drover\'s'], epic: ['Lastmile', 'Unburied', 'Sole Survivor\'s'] },
  // ── To stand in front ──
  { id: 'threshold', role: 'tank', shares: { hp: 0.62, guard: 0.38 }, suffix: 'of the Threshold', rare: ['Doorwarden\'s', 'Gatekeeper\'s', 'Watchman\'s', 'Bridgeholder\'s'], epic: ['Kingswarden\'s', 'Bulwarkborn', 'Neverfall'] },
  { id: 'anvil', role: 'tank', shares: { power: 0.27, hp: 0.43, guard: 0.3 }, suffix: 'of the Anvil', rare: ['Hammerproof', 'Blacksmith\'s', 'Stubborn', 'Sergeant\'s'], epic: ['Ironmonarch\'s', 'Twice-Forged', 'Battlewall'] },
  { id: 'cairn', role: 'tank', shares: { hp: 0.85, guard: 0.15 }, suffix: 'of the Cairn', rare: ['Gravedigger\'s', 'Stonepiled', 'Barrowman\'s', 'Heavyset'], epic: ['Mountainhearted', 'Titanbone', 'Standing Stone'] },
  // ── To keep others standing ──
  { id: 'lantern', role: 'heal', shares: { power: 0.5, spirit: 0.3, hp: 0.2 }, suffix: 'of the Lantern', rare: ['Lamplighter\'s', 'Midwife\'s', 'Hearthkeeper\'s', 'Candleblessed'], epic: ['Dawnkindler\'s', 'Beaconborn', 'Mercybringer\'s'] },
  { id: 'vigil', role: 'heal', shares: { spirit: 0.42, hp: 0.33, power: 0.25 }, suffix: 'of the Vigil', rare: ['Sleepless', 'Almoner\'s', 'Bedside', 'Quietvoiced'], epic: ['Saintsbone', 'Everwake', 'Deathbedside'] },
  { id: 'bellrope', role: 'heal', shares: { power: 0.45, haste: 0.27, spirit: 0.28 }, suffix: 'of the Bell Rope', rare: ['Sexton\'s', 'Bellringer\'s', 'Firstcalled', 'Matins'], epic: ['Highcantor\'s', 'Bellwrought', 'Hourkeeper\'s'] },
];
export const PROFILES: Readonly<Record<ProfileId, Profile>> = Object.fromEntries(list.map((p) => [p.id, p])) as Record<ProfileId, Profile>;
export const PROFILE_IDS = list.map((p) => p.id);

/** What a class can be after. One that does not heal is not shown gear for healing. */
export const CLASS_ROLES: Readonly<Record<ClassId, readonly GearRole[]>> = { warrior: ['damage', 'tank'], mage: ['damage', 'heal'], ranger: ['damage'] };

/** Common things have no name and no direction: a bit of everything, for whoever it was made for. */
export const PLAIN_SHARES: Readonly<Record<ClassId | 'anyone', Shares>> = { warrior: { power: 0.46, hp: 0.54 }, mage: { power: 0.62, hp: 0.38 }, ranger: { power: 0.6, hp: 0.4 }, anyone: { power: 0.5, hp: 0.5 } };

/**
 * Whoever hits things from arm's length is hit back. Damage gear gives this much of everything else up for health, by who it is
 * made for: that is how the first version's three pieces were for each class. Without it a warrior kills a sixth faster and
 * falls over as fast (measured: tests/bots/gearWorth.ts).
 */
const BLOOD: Readonly<Record<ClassId, number>> = { warrior: 0.38, ranger: 0.15, mage: 0.04 };
export function sharesFor(profile: Profile, c: ClassId | null): Shares {
  const k = c && profile.role === 'damage' ? BLOOD[c] : 0;
  if (k === 0) return profile.shares;
  const out: Record<string, number> = {};
  let hp = profile.shares.hp ?? 0;
  for (const [id, v] of Object.entries(profile.shares)) if (id !== 'hp') { out[id] = v * (1 - k); hp += v * k; }
  return { ...out, hp };
}
/** The one class a thing is made for, or null for what is made for several. */
export function makerOf(base: ItemBase, classId?: ClassId | null): ClassId | null {
  if (classId) return classId;
  const who = (['warrior', 'mage', 'ranger'] as const).filter((c) => madeFor(base, c));
  return who.length === 1 ? who[0]! : null;
}

/** Weapons are for hitting: whatever else they do, this much of their points goes there first. */
export const WEAPON_POWER = 0.45;
export const isArm = (slot: ItemSlot): boolean => slot === 'mainhand' || slot === 'twohand';

/** Some things are only ever made for one purpose. Everything else fits every purpose of whoever can use it. */
const ONLY: Readonly<Partial<Record<WeaponType, readonly GearRole[]>>> = { shield: ['tank'], greatsword: ['damage'], greataxe: ['damage'], maul: ['damage'], offblade: ['damage'], quiver: ['damage'], bow: ['damage'] };
/** Nobody guards with a ring of fire, and nobody burns with a ring of patience. */
const TRINKET_ONLY: Readonly<Record<string, readonly ProfileId[]>> = { charm: ['longroad', 'threshold', 'cairn', 'anvil', 'lantern', 'vigil'], ember: ['kiln', 'whetstone', 'westwind', 'hail', 'quarry', 'bellrope'] };

/** The profiles a piece can come in. `classId`: for somebody; otherwise for anybody who could use it. */
export function profilesFor(base: ItemBase, classId: ClassId | null, role?: GearRole): readonly Profile[] {
  const who = classId ? [classId] : base.classes ?? (['warrior', 'mage', 'ranger'] as const);
  const roles = new Set(who.flatMap((c) => CLASS_ROLES[c]));
  const only = base.weapon ? ONLY[base.weapon] : undefined, trinket = TRINKET_ONLY[base.id];
  // A blade made mostly for walking would only be a worse one of the quarry kind.
  const fits = list.filter((p) => roles.has(p.role) && (!only || only.includes(p.role)) && (!trinket || trinket.includes(p.id)) && !(isArm(base.slot) && p.id === 'longroad'));
  const wanted = role ? fits.filter((p) => p.role === role) : fits;
  // A greatsword for somebody who guards: there is none, so they get a good greatsword.
  return wanted.length > 0 ? wanted : fits;
}
