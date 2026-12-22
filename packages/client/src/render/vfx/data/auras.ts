import type { BurstSpec } from '../core/particles.ts';

/**
 * What an aura sheds for as long as it lasts, per second. Quiet by design: a glance should find it,
 * a fight should not be made of it. Tonics that last ten minutes are the quietest of all.
 */
export interface Drip { rate: number; spec: BurstSpec }
export const DRIPS: Readonly<Record<string, readonly Drip[]>> = {
  poison_arrow: [{ rate: 8, spec: { shape: 'puff', n: 1, ramp: 'nature', stage: [0.2, 3], glow: 0.3, life: [420, 700], size: [0.07, 0.14], from: { k: 'body' }, out: [0.1, 0.4], up: [0, 0.5], gravity: 11, bounce: 0, align: 'tumble' } }],
  champion_enrage: [{ rate: 24, spec: { shape: 'flame', n: 1, ramp: 'ember', stage: [0.4, 3.6], glow: 1, life: [360, 640], size: [0.12, 0.27], long: 2, tipFirst: true, from: { k: 'body' }, out: [0.1, 0.4], up: [1.4, 3], drag: 0.8 } }],
  frost_nova: [{ rate: 3, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.8], glow: 0.6, life: [500, 800], size: [0.035, 0.06], long: 1.6, curve: 'soft', from: { k: 'disc', r: 0.6, y: 0.2 }, up: [0.3, 0.9], drag: 0.6, align: 'tumble', spin: [2, 5] } }],
  // Dungeon master affixes. A whole garrison wears them, so they stay thin; the paint does most of the telling.
  affix_swift: [{ rate: 11, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 0.8], glow: 1, life: [360, 560], size: [0.045, 0.07], long: 11, curve: 'soft', orbit: { r: [0.85, 0.7], h: [0.15, 1.7], turns: [0.35, 0.6], ease: 'lin' }, follow: true } }],
  affix_burning: [{ rate: 8, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [340, 600], size: [0.1, 0.22], long: 2, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [1.1, 2.4], drag: 0.8 } }],
  affix_armored: [{ rate: 1.6, spec: { shape: 'shard', n: 1, ramp: 'steel', stage: [0, 1.4], glow: 1, life: [240, 380], size: [0.05, 0.08], long: 1.4, curve: 'soft', from: { k: 'body' }, out: [0.3, 0.7] } }],
  affix_frenzied: [{ rate: 2.5, spec: { shape: 'shard', n: 1, ramp: 'rage', stage: [1, 3.2], glow: 0.9, life: [380, 620], size: [0.05, 0.09], long: 2.2, from: { k: 'body' }, out: [0.1, 0.4], up: [0.8, 1.8], drag: 0.8 } }],
  frenzy: [{ rate: 15, spec: { shape: 'flame', n: 1, ramp: 'rage', stage: [0.5, 3.4], glow: 1, life: [320, 560], size: [0.1, 0.2], long: 2.3, tipFirst: true, from: { k: 'body' }, out: [0.1, 0.5], up: [1.6, 3.2], drag: 0.8 } }],
  searing: [{ rate: 6, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [300, 520], size: [0.07, 0.14], long: 1.8, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [0.9, 2], drag: 0.8 } }],
  crippling_ash: [{ rate: 7, spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [1.6, 3.6], life: [420, 700], size: [0.09, 0.18], curve: 'puff', orbit: { r: [0.7, 0.55], h: [0.12, 0.35], turns: [0.4, 0.8], ease: 'lin' }, align: 'tumble', spin: [1, 3], follow: true } }],

  // What the warrior's and the mage's new blows leave behind: the same wound and the same fire, only more of it.
  deep_wound: [{ rate: 13, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0, 2.6], glow: 0.12, life: [420, 760], size: [0.05, 0.1], long: 1.9, from: { k: 'body' }, out: [0.1, 0.5], up: [-0.2, 0.6], gravity: 14, bounce: 0 } }],
  ablaze: [{ rate: 12, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [300, 520], size: [0.1, 0.2], long: 1.8, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [0.9, 2], drag: 0.8 } }],

  // Briarvale.
  hamstrung: [{ rate: 6, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0.2, 2.6], glow: 0.1, life: [260, 460], size: [0.04, 0.08], long: 1.8, from: { k: 'disc', r: 0.28, y: 0.42 }, out: [0.1, 0.5], up: [-0.4, 0.3], gravity: 12, bounce: 0 } }],
  bleeding: [{ rate: 9, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0, 2.6], glow: 0.12, life: [420, 760], size: [0.05, 0.1], long: 1.9, from: { k: 'body' }, out: [0.1, 0.5], up: [-0.2, 0.6], gravity: 14, bounce: 0 } }],
  soaked: [
    { rate: 11, spec: { shape: 'shard', n: 1, ramp: 'brine', stage: [0, 2], glow: 0.5, life: [340, 620], size: [0.04, 0.075], long: 2.2, from: { k: 'body' }, out: [0.05, 0.3], up: [-0.4, 0], gravity: 11, bounce: 0 } },
    { rate: 3, spec: { shape: 'puff', n: 1, ramp: 'brine', stage: [0.6, 2.4], glow: 0.3, life: [260, 420], size: [0.1, 0.18], curve: 'puff', from: { k: 'disc', r: 0.45, y: 0.03 }, out: [0.2, 0.6], up: [0.4, 1], gravity: 7 } },
  ],
  hot_wax: [
    { rate: 6, spec: { shape: 'puff', n: 1, ramp: 'wax', stage: [0.4, 2.4], glow: 0.2, life: [560, 900], size: [0.07, 0.15], from: { k: 'body' }, out: [0.05, 0.25], up: [-0.2, 0.1], gravity: 5, bounce: 0, align: 'tumble' } },
    { rate: 6, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [280, 480], size: [0.07, 0.15], long: 1.8, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.2], up: [0.8, 1.7], drag: 0.8 } },
    { rate: 2, spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [1.8, 4], life: [600, 1000], size: [0.1, 0.2], curve: 'puff', from: { k: 'body' }, up: [0.9, 1.6], drag: 0.6, align: 'tumble', spin: [0.4, 1.4] } },
  ],
  spider_venom: [
    { rate: 7, spec: { shape: 'puff', n: 1, ramp: 'venom', stage: [0.2, 3], glow: 0.35, life: [420, 760], size: [0.06, 0.13], from: { k: 'body' }, out: [0.05, 0.3], up: [-0.2, 0.3], gravity: 9, bounce: 0, align: 'tumble' } },
    { rate: 3, spec: { shape: 'puff', n: 1, ramp: 'venom', stage: [0.8, 3], glow: 0.35, life: [500, 800], size: [0.05, 0.1], curve: 'puff', from: { k: 'body' }, up: [0.5, 1.1], drag: 0.6 } },
  ],
  webbed: [{ rate: 2.5, spec: { shape: 'shard', n: 1, ramp: 'silk', stage: [0.4, 2], glow: 0.2, life: [600, 1000], size: [0.016, 0.026], long: 12, curve: 'soft', from: { k: 'disc', r: 0.6, y: 0.3 }, out: [0.1, 0.4], up: [0.1, 0.5], drag: 1 } }],
  grasped: [{ rate: 7, spec: { shape: 'flame', n: 1, ramp: 'grave', stage: [0.6, 3.8], glow: 0.9, life: [380, 640], size: [0.07, 0.15], long: 1.8, tipFirst: true, from: { k: 'disc', r: 0.6, y: 0.1 }, up: [0.7, 1.6], drag: 1 } }],
  // Crumbs. Nobody eats tidily on campaign.
  eating: [{ rate: 5, spec: { shape: 'chunk', n: 1, ramp: 'leaf', stage: [0.4, 1.6], life: [380, 620], size: [0.03, 0.06], from: { k: 'disc', r: 0.26, y: 1.25 }, out: [0.1, 0.4], up: [0, 0.8], gravity: 11, bounce: 0, align: 'tumble', spin: [4, 10] } }],
  swiftness: [{ rate: 10, spec: { shape: 'shard', n: 1, ramp: 'wind', stage: [0.4, 2.4], glow: 0.6, life: [340, 560], size: [0.035, 0.06], long: 12, curve: 'soft', orbit: { r: [0.7, 0.6], h: [0.12, 0.9], turns: [0.35, 0.6], ease: 'lin' }, follow: true } }],
  barkskin: [{ rate: 0.7, spec: { shape: 'shard', n: 1, ramp: 'nature', stage: [1.4, 3.4], life: [1100, 1700], size: [0.05, 0.08], flat: 0.2, long: 1.7, curve: 'soft', from: { k: 'body' }, out: [0.2, 0.5], up: [-0.5, -0.1], drag: 0.4, align: 'tumble', spin: [1, 4] } }],
  might: [{ rate: 2.2, spec: { shape: 'shard', n: 1, ramp: 'rage', stage: [0.6, 3.2], glow: 1, life: [500, 850], size: [0.035, 0.06], long: 2.6, from: { k: 'body' }, out: [0.05, 0.25], up: [0.7, 1.5], drag: 0.6 } }],
};
