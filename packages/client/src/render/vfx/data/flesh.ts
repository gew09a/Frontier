import { ENEMIES } from '@frontier/shared';
import type { BurstLayer, Seq } from '../core/stage.ts';

/**
 * What bodies are made of, for wounds and for the end. The Ashen Horde burns out in embers (see
 * world.ts). What lives in Briarvale bleeds, dark and little; spiders leak; the barrow dead have
 * nothing left but bone and a cold light that goes out.
 */
export type Flesh = 'ember' | 'blood' | 'ichor' | 'bone';

const FLESH: Readonly<Record<string, Flesh>> = {
  skirmisher: 'blood', cultist: 'blood',
  hound: 'blood', hound_pale: 'bone',
  boar: 'blood', wolf: 'blood', greymaw: 'blood', bear: 'blood', bogling: 'blood', bogling_caller: 'blood', mudwallow: 'blood', burrowkin: 'blood', fusetosser: 'blood', tallowick: 'blood',
  spinner: 'ichor', spiderling: 'ichor', silkmother: 'ichor', cutthroat: 'blood', poacher: 'blood', rusk: 'blood',
  skeleton: 'bone', wight: 'bone', barrow_guard: 'bone', hollow_king: 'bone',
};
/** Bodies of the big world that are not simply alive. Whoever borrows one is made of the same. */
const NOT_BLOOD: readonly (readonly [RegExp, Flesh])[] = [
  [/^(bone|revenant|frost_dead|wight|skeleton|barrow|pale_|embalmed|tomb_|bog_wraith|drowned|ghoul|charnel)/, 'bone'], [/(shade|gloam|umbral|choir|eclipse|lantern_eater|wraith)/, 'bone'],
  [/(beetle|scorpion|crab|worm$|moth|spin|spider|ooze|osier|treant|strawman|hedge_)/, 'ichor'], [/(fire|magma|cinder|salamander|storm_el|rift_)/, 'ember'], [/(stone_|frost_el|water_el)/, 'bone'],
];
const bodies = new Map<string, Flesh>();
export function fleshOf(def: string): Flesh {
  const own = FLESH[def] ?? bodies.get(def);
  if (own) return own;
  const body = (ENEMIES as Readonly<Record<string, { body?: string }>>)[def]?.body, flesh = body === undefined ? 'ember' : FLESH[body] ?? NOT_BLOOD.find(([re]) => re.test(body))?.[1] ?? 'blood';
  bodies.set(def, flesh);
  return flesh;
}
/** Raised from ash or not: people of the Horde bleed, but still leave it as embers. */
export const passingOf = (def: string): Flesh => (def === 'skirmisher' || def === 'cultist' ? 'ember' : fleshOf(def));

const wet = (ramp: 'blood' | 'venom', n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp, stage: [0.2, 2.6], glow: ramp === 'blood' ? 0.1 : 0.35, life: [260, 520], size: [0.045, 0.09], long: 1.8, stretch: 0.15, along: [2, 6], cone: 0.8, up: [0.2, 2.4], gravity: 19, bounce: 0, ...o });
const splinters = (n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'chunk', n, ramp: 'bone', stage: [0.3, 2], life: [420, 780], size: [0.05, 0.11], along: [2, 5], cone: 1, up: [1.4, 4], gravity: 19, bounce: 0.35, align: 'tumble', spin: [8, 18], ...o });

/** On top of any blow with a weapon that bites. The star stays the message; this is the consequence. */
export const WOUND: Readonly<Record<Flesh, Seq | null>> = { ember: null, blood: [wet('blood', 8)], ichor: [wet('venom', 8)], bone: [splinters(5)] };
/** And on players: less, so nothing covers the hero. */
export const WOUND_PLAYER: Seq = [wet('blood', 4)];

const thud = (at: number): Seq => [
  { k: 'burst', at, shape: 'puff', n: 9, ramp: 'haze', stage: [0.6, 3], life: [420, 820], size: [0.18, 0.42], curve: 'puff', from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.08 }, out: [0.8, 2], up: [0.2, 0.8], drag: 3.4, align: 'tumble', spin: [1, 3] },
];
/** An enemy falls. At the feet, sizes scale with the body. */
export const DEATH: Readonly<Record<Exclude<Flesh, 'ember'>, Seq>> = {
  blood: [
    wet('blood', 18, { from: { k: 'body' }, along: [0.5, 3.4], cone: 2, up: [0.8, 3.6], size: [0.055, 0.12], life: [380, 720] }), ...thud(380),
    { k: 'decal', at: 420, style: 'scorch', ramp: 'blood', stage: [1.8, 2.6], ms: 5200, r: [0.2, 0.95], ease: 'outQ', grow: 0.35, hold: 0.6, alpha: 0.72 },
  ],
  ichor: [
    wet('venom', 24, { from: { k: 'body' }, along: [0.5, 4], cone: 2, up: [1, 4.4], size: [0.06, 0.13], life: [400, 780] }), ...thud(420),
    { k: 'burst', at: 60, shape: 'puff', n: 8, ramp: 'venom', stage: [0.2, 3], glow: 0.35, life: [460, 860], size: [0.1, 0.26], from: { k: 'body' }, out: [0.6, 1.8], up: [0.8, 2.6], gravity: 14, bounce: 0, align: 'tumble' },
    { k: 'decal', at: 420, style: 'scorch', ramp: 'venom', stage: [2.4, 3.2], ms: 5200, r: [0.2, 1.15], ease: 'outQ', grow: 0.35, hold: 0.6, alpha: 0.72 },
  ],
  bone: [
    splinters(16, { from: { k: 'body' }, along: [0.4, 2.6], cone: 2, up: [1.4, 4.4], size: [0.06, 0.16], life: [700, 1200] }),
    // What kept it standing leaves first, upward, and goes out.
    { k: 'glyph', glyph: 'star', ramp: 'grave', stage: [0.4, 2.6], ms: 260, size: [0.8, 2.6], y: 1.2, ease: 'outQ', hold: 0.25, flash: true },
    { k: 'burst', shape: 'flame', n: 14, ramp: 'grave', stage: [0.4, 3.9], glow: 1, life: [600, 1200], size: [0.12, 0.28], long: 2.2, tipFirst: true, from: { k: 'body' }, out: [0.1, 0.7], up: [1.6, 4], drag: 1.2, over: 260 },
    ...thud(400), { k: 'burst', at: 420, shape: 'puff', n: 8, ramp: 'soot', stage: [1, 3.6], life: [800, 1500], size: [0.16, 0.38], curve: 'puff', from: { k: 'disc', r: 0.7, y: 0.15 }, out: [0.1, 0.5], up: [0.4, 1.2], drag: 0.8, align: 'tumble', spin: [0.4, 1.6], over: 700 },
  ],
};

/** A lord of the vale goes down: the same end, and everybody in the field sees it. Metres, not body sizes. */
export const LORD_FALL: Readonly<Record<Exclude<Flesh, 'ember'>, Seq>> = {
  blood: [{ k: 'decal', at: 520, style: 'shock', ramp: 'haze', stage: [0.2, 2.4], ms: 620, r: [0.8, 5], width: 1.1, ease: 'outQ', hold: 0.2 }, ...thud(520), { k: 'shake', at: 520, amount: 0.4 }],
  ichor: [{ k: 'decal', at: 560, style: 'shock', ramp: 'venom', stage: [1, 3], ms: 620, r: [0.8, 5], width: 1, ease: 'outQ', hold: 0.2 }, wet('venom', 30, { at: 200, from: { k: 'body' }, along: [2, 8], cone: 3, up: [3, 8], size: [0.08, 0.17], life: [600, 1100] }), { k: 'shake', at: 560, amount: 0.35 }],
  bone: [
    { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'grave', stage: [0.2, 2.8], ms: 1900, len: [3, 13], width: [3.4, 0.8], ease: 'outQ', alpha: 0.7, add: 0.45, hold: 0.3 },
    { k: 'burst', at: 120, shape: 'flame', n: 34, ramp: 'grave', stage: [0.2, 3.9], glow: 1, life: [700, 1500], size: [0.25, 0.6], long: 2.2, tipFirst: true, from: { k: 'disc', r: 1.2, y: 0.4 }, out: [0.2, 1.6], up: [3, 8], drag: 1.2, over: 900 },
    { k: 'decal', at: 900, style: 'shock', ramp: 'grave', stage: [0.4, 3], ms: 760, r: [1, 7.5], width: 1.6, ease: 'outQ', hold: 0.2 }, { k: 'burst', at: 900, shape: 'puff', n: 20, ramp: 'soot', stage: [0.8, 3.6], life: [900, 1700], size: [0.5, 1.1], curve: 'puff', from: { k: 'rim', r: 1.6, jitter: 0.4, y: 0.1 }, out: [1.4, 4], up: [0.3, 1.4], drag: 2.2, align: 'tumble', spin: [0.4, 1.6] },
    { k: 'shake', amount: 0.25 }, { k: 'shake', at: 900, amount: 0.55 },
  ],
};

/** The corpse goes. Beasts sink into the soil that feeds on them, bones turn to dust. */
export const PASSING: Readonly<Record<Exclude<Flesh, 'ember'>, Seq>> = {
  blood: [
    { k: 'decal', style: 'scorch', ramp: 'mud', stage: [2, 3], ms: 2400, r: [0.4, 1.1], ease: 'outQ', grow: 0.3, hold: 0.5, alpha: 0.7 },
    { k: 'burst', shape: 'puff', n: 9, ramp: 'soot', stage: [1.6, 3.8], life: [700, 1200], size: [0.16, 0.36], curve: 'puff', from: { k: 'rim', r: 0.6, jitter: 0.5, y: 0.08 }, out: [0.2, 0.6], up: [0.3, 0.9], drag: 1.6, align: 'tumble', spin: [0.4, 1.4], over: 600 },
    // Flies.
    { k: 'burst', shape: 'shard', n: 12, ramp: 'obsidian', stage: [2.4, 4], life: [900, 1700], size: [0.025, 0.045], long: 1.4, curve: 'soft', orbit: { r: [0.3, 1.1], h: [0.3, 1.9], turns: [0.8, 2.2], ease: 'lin' }, over: 500 },
  ],
  ichor: [
    { k: 'burst', shape: 'puff', n: 10, ramp: 'venom', stage: [1.6, 3.6], glow: 0.2, life: [600, 1100], size: [0.12, 0.3], curve: 'puff', from: { k: 'disc', r: 0.7, y: 0.1 }, out: [0.1, 0.5], up: [0.4, 1.2], drag: 1.2, over: 600 },
    { k: 'burst', shape: 'shard', n: 14, ramp: 'silk', stage: [1, 3], life: [700, 1300], size: [0.016, 0.03], long: 12, curve: 'soft', from: { k: 'disc', r: 0.7, y: 0.2 }, out: [0.1, 0.5], up: [0.4, 1.4], drag: 0.8, align: 'tumble', spin: [0.4, 1.4], over: 600 },
  ],
  bone: [
    { k: 'burst', shape: 'chunk', n: 18, ramp: 'bone', stage: [1, 3.4], life: [600, 1100], size: [0.04, 0.12], from: { k: 'disc', r: 0.9, y: 0.25 }, out: [0.2, 0.8], up: [0.5, 1.6], gravity: 3, drag: 1, align: 'tumble', spin: [2, 6], over: 500 },
    { k: 'burst', shape: 'flame', n: 8, ramp: 'grave', stage: [0.8, 3.9], glow: 0.9, life: [600, 1100], size: [0.07, 0.16], long: 2, tipFirst: true, curve: 'soft', from: { k: 'disc', r: 0.7, y: 0.1 }, up: [0.8, 2], drag: 0.6, over: 500 },
    { k: 'burst', shape: 'puff', n: 6, ramp: 'soot', stage: [1.4, 3.6], life: [700, 1200], size: [0.2, 0.44], curve: 'puff', from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.1 }, out: [0.3, 0.9], up: [0.2, 0.7], drag: 1.6, align: 'tumble', spin: [0.4, 1.6], over: 300 },
  ],
};

const earth = (n: number): BurstLayer => ({ k: 'burst', shape: 'chunk', n, ramp: 'mud', stage: [0.6, 2.6], life: [500, 900], size: [0.07, 0.18], from: { k: 'rim', r: 0.6, jitter: 0.4 }, out: [0.6, 1.8], up: [2, 4.6], gravity: 18, bounce: 0.2, align: 'tumble', spin: [6, 14] });
/** The next one. Living things simply come out of the brush; the dead dig themselves out. */
export const RETURN: Readonly<Record<Exclude<Flesh, 'ember'>, Seq>> = {
  blood: thud(0), ichor: [...thud(0), { k: 'burst', shape: 'shard', n: 10, ramp: 'silk', stage: [0.6, 2.6], glow: 0.2, life: [500, 900], size: [0.018, 0.03], long: 12, from: { k: 'body' }, out: [0.4, 1.2], up: [0.2, 1.2], drag: 2 }],
  bone: [
    { k: 'decal', style: 'scorch', ramp: 'mud', stage: [2, 3], ms: 2200, r: [0.5, 1.4], ease: 'outQ', grow: 0.3, hold: 0.5, alpha: 0.85 }, earth(14),
    { k: 'burst', shape: 'flame', n: 12, ramp: 'grave', stage: [0.5, 3.8], glow: 1, life: [420, 800], size: [0.14, 0.3], long: 2.1, tipFirst: true, from: { k: 'rim', r: 0.6, jitter: 0.4 }, up: [1.6, 4], out: [0.1, 0.5], drag: 2.2, over: 240 },
  ],
};
