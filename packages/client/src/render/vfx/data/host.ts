import { AT_HOME, HOST_ABILITIES, type EnemyAbilityDef } from '@frontier/shared';
import type { RampName } from '../core/ramps.ts';
import type { BurstLayer, Seq } from '../core/stage.ts';
import { ENEMY_FX } from './enemy.ts';
import type { AbilityFx } from './types.ts';
import { VALE_FX } from './vale.ts';

/**
 * The Host at work. Its soldiers throw what they make: clay, slag, live coals; the lords of the strongholds hit with
 * what their country is made of. Where a blow lands is drawn exactly as wide as its warning was, in that stuff.
 */
type Stuff = 'clay' | 'iron' | 'fire' | 'dust' | 'wood' | 'stone' | 'frost' | 'water' | 'silt' | 'copper' | 'salt' | 'law' | 'spark' | 'dark' | 'paper';
const RAMP: Readonly<Record<Stuff, RampName>> = { clay: 'mud', iron: 'steel', fire: 'fire', dust: 'dust', wood: 'leaf', stone: 'dust', frost: 'frost', water: 'brine', silt: 'mud', copper: 'venom', salt: 'bone', law: 'holy', spark: 'arcane', dark: 'shadow', paper: 'silk' };
const BITS: Readonly<Partial<Record<Stuff, RampName>>> = { iron: 'dust', stone: 'mud', wood: 'mud', fire: 'ember', copper: 'nature', dark: 'obsidian' };
const HOT: ReadonlySet<Stuff> = new Set(['fire', 'frost', 'law', 'spark', 'dark', 'copper']);
const MADE_OF: Readonly<Record<string, Stuff>> = {
  h_shield_shove: 'iron', h_pike: 'iron', h_quarrel: 'iron', h_whip: 'dust', h_wet_clay: 'clay', h_press: 'clay', h_chain: 'iron', h_short_weight: 'iron', h_shears: 'iron', h_drive: 'dust', h_lasso: 'dust', h_stampede: 'dust', h_dust: 'dust', h_snap: 'iron', h_tail: 'silt',
  h_undertow: 'water', h_course: 'stone', h_sandglass: 'law', h_low_water: 'water', h_high_water: 'water', h_silt: 'silt', h_timber: 'wood', h_splinters: 'wood', h_boarding: 'iron', h_sentence: 'law', h_next: 'iron', h_grind: 'stone', h_boulders: 'stone', h_two_banners: 'iron', h_arrow_cloud: 'iron',
  h_glaze: 'copper', h_crackle: 'copper', h_green_breath: 'copper', h_salt_line: 'salt', h_long_winter: 'frost', h_axe_down: 'iron', h_snuff: 'dark', h_dark_breath: 'dark', h_ration: 'dark', h_requisition: 'paper', h_strike: 'spark', h_ground_wire: 'spark', h_wheel: 'clay', h_thumb: 'clay', h_wedge: 'clay',
};
const stuffOf = (d: EnemyAbilityDef): Stuff => MADE_OF[d.id] ?? (d.school === 'fire' ? 'fire' : 'dust');

const spray = (s: Stuff, n: number, r: number, over: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: s === 'fire' ? 'flame' : 'puff', n, ramp: RAMP[s], stage: [0.2, 2.8], ...(s === 'fire' ? { glow: 1, long: 2, stretch: 0.12 } : { curve: 'puff' as const, align: 'tumble' as const, spin: [0.6, 2.4] as const }), life: [420, 860], size: [0.34, 0.86], from: { k: 'disc', r, y: 0.15 }, out: [1, 3], up: [0.8, 3], drag: 2.6, ...over });
const bits = (s: Stuff, n: number, r: number, over: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: s === 'wood' || s === 'salt' || s === 'frost' ? 'shard' : 'chunk', n, ramp: BITS[s] ?? RAMP[s], stage: [0.3, 2.2], life: [520, 980], size: [0.09, 0.27], from: { k: 'disc', r, y: 0.1 }, out: [1.6, 4.6], up: [3, 7.4], gravity: 20, bounce: 0.25, align: 'tumble', spin: [5, 13], ...(HOT.has(s) ? { glow: 0.8 } : {}), ...over });

function landing(d: EnemyAbilityDef, s: Stuff): Seq {
  const q = d.telegraph!.shape, ramp = RAMP[s], shake: Seq = [{ k: 'shake', amount: d.fx.tier === 'large' ? 0.42 : 0.2 }];
  if (q.k === 'circle') return [
    { k: 'decal', style: 'shock', ramp, stage: [0.2, 2.4], ms: 440, r: [q.r * 0.3, q.r * 1.05], width: Math.min(1.5, q.r * 0.32), ease: 'outQ', hold: 0.25 },
    { k: 'decal', style: 'scorch', ramp: s === 'fire' ? 'soot' : ramp, stage: [2.4, 3.4], ms: s === 'clay' || s === 'fire' ? 3600 : 1700, r: [q.r * 0.5, q.r * 0.94], ease: 'outQ', grow: 0.2, hold: 0.55, alpha: 0.7, ...(s === 'fire' ? { hot: 0.4 } : {}) },
    spray(s, Math.round(10 + q.r * 3), q.r * 0.55), bits(s, Math.round(8 + q.r * 2), q.r * 0.5), ...shake,
  ];
  if (q.k === 'ring') {
    const from = { k: 'rim', r: (q.r + q.inner) / 2, jitter: (q.r - q.inner) * 0.42, y: 0.1 } as const;
    return [{ k: 'decal', style: 'shock', ramp, stage: [0.2, 2.6], ms: 580, r: [q.inner, q.r * 1.05], width: (q.r - q.inner) * 0.45, ease: 'outQ', hold: 0.25 }, spray(s, 30, 0, { from }), bits(s, 20, 0, { from }), ...shake];
  }
  if (q.k === 'cone') {
    const half = q.angle / 2;
    return [
      { k: 'arc', style: s === 'iron' ? 'slash' : 'crescent', ramp, stage: [0, 2.2], ms: 420, r: [q.r * 0.24, q.r * 0.96], width: [q.r * 0.24, q.r * 0.1], span: [half, -half], y: 0.6, lift: 0.5, hold: 0.45, ease: 'outQ' },
      spray(s, 34, 0, { from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.4 }, along: [q.r * 0.7, q.r * 2.4], cone: half * 0.9, out: [0, 0.6], up: [0.4, 2], drag: 2.4 }),
      { k: 'decal', style: 'blade', ramp: s === 'fire' ? 'soot' : ramp, stage: [1.2, 3], ms: 1200, r: [q.r, q.r], width: half, sweep: 0.25, hold: 0.5, alpha: 0.7 }, ...shake,
    ];
  }
  const run = { from: { k: 'rim', r: 0.6, jitter: 0.5, y: 0.2 } as const, along: [q.len * 0.4, q.len * 2.1] as const, cone: 0.1, out: [0, q.width * 0.3] as const, drag: 2.3 };
  return [{ k: 'line', glyph: 'streak', axis: 'to', ramp, stage: [0, 2], ms: 380, len: [q.len * 0.75, q.len], width: [q.width * 0.62, q.width * 0.24], y: s === 'iron' ? 1.05 : 0.3, ease: 'outQ', hold: 0.4 }, spray(s, Math.round(16 + q.len), 0, { ...run, up: [0.3, 1.6] }), bits(s, 12, 0, { ...run, up: [1.5, 4] }), ...shake];
}
const THROWN: Readonly<Record<string, AbilityFx['thrown']>> = {
  h_fire_pot: { what: 'keg', ms: 460, arc: 0.16 }, h_pot_rain: { what: 'keg', ms: 460, arc: 0.2 }, h_wet_clay: { what: 'rock', ms: 460, arc: 0.16 }, h_boulders: { what: 'rock', ms: 480, arc: 0.2 }, h_flue: { what: 'meteor', ms: 560, arc: 0 }, h_kiln_day: { what: 'meteor', ms: 560, arc: 0 },
};
const V = VALE_FX as Readonly<Record<string, AbilityFx>>, E = ENEMY_FX as Readonly<Record<string, AbilityFx>>;
/** In the second world whoever shoots has a sling (frontline/wear): the same shot, a stone. */
const SLUNG: AbilityFx = { ...V.e_rock_toss!, bolt: { ...V.e_rock_toss!.bolt!, size: 0.17, lob: 0.04 } };
function made(d: EnemyAbilityDef): AbilityFx {
  // Whistles, bolts and quarrels are the same whoever they work for.
  if (d.id.startsWith('h_call_')) return V.e_call_sashes!;
  if (d.id === 'h_quarrel') return AT_HOME ? V.e_loose! : SLUNG;
  const s = stuffOf(d), ramp = RAMP[s], k = d.fx.tier === 'large' ? 1.35 : d.fx.tier === 'medium' ? 1 : 0.8, hot = HOT.has(s), out: AbilityFx = {};
  if (d.projectileSpeed > 0) { out.bolt = { head: 'prism', ramp, size: 0.28, spin: 4, streak: [2.4, 0.3], halo: hot ? 0.9 : 0 }; out.release = E.e_ash_bolt!.release ?? []; }
  if (d.castMs > 0) out.cast = {
    anchor: d.fx.cast === 'shout' ? 'head' : 'muzzle', gather: { shape: 'shard', ramp, rate: [6, 24 * k], r: 0.9 * k, size: 0.07 * k, long: 2.4, glow: hot ? 0.9 : 0.2, stage: [2.8, 0.4] },
    rise: { shape: 'puff', ramp: s === 'fire' ? 'soot' : ramp, rate: [3, 16 * k], r: 0.9 * k, size: 0.17 * k, up: [0.4, 1.4], glow: 0 },
  };
  if (d.telegraph) out.land = landing(d, s); else if (!d.projectileSpeed) out.swing = V.e_maul_swipe!.swing ?? [];
  if (THROWN[d.id]) out.thrown = THROWN[d.id]!;
  return out;
}
export const HOST_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(HOST_ABILITIES.map((d) => [d.id, made(d)]));
