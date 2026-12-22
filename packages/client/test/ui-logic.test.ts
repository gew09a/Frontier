import { describe, expect, it } from 'vitest';
import { ABILITIES, AURAS, skillOf, type ItemInstance } from '@frontier/shared';
import { failText, gate, type ErrorLine } from '../src/ui/logic/errors.ts';
import { amount, auraText, castText, cooldownText, keyLabel } from '../src/ui/logic/format.ts';
import { consider } from '../src/ui/logic/levels.ts';
import { sweepOf, type Sweep } from '../src/ui/logic/slot.ts';
import { aggroCue, threatView, type ThreatInput, type ThreatView } from '../src/ui/logic/threat.ts';
import { describe as tip, facts, overTime } from '../src/ui/logic/abilityText.ts';
import { compareItems, statText, verdict } from '../src/ui/logic/tooltip.ts';
import { stepGauge } from '../src/ui/parts/gauge.ts';
import { hudScale, MIN_W } from '../src/ui/prefs.ts';

describe('text', () => {
  it('keeps small numbers exact and shortens big ones', () => {
    expect([0, 87.6, 1184, 9999, 12_540, 1_250_000].map(amount)).toEqual(['0', '88', '1,184', '9,999', '12.5k', '1.2m']);
  });
  it('rounds cooldowns up and goes quiet in the last second', () => {
    expect([0, 1000, 1001, 4200, 14_000, 120_000].map(cooldownText)).toEqual(['', '', '2', '5', '14', '2m']);
  });
  it('shows aura tenths only when it is about to end', () => {
    expect([90_000, 12_000, 3000, 2940, 80, 0].map(auraText)).toEqual(['2m', '12', '3', '3.0', '0.1', '']);
    expect(castText(-50)).toBe('0.0');
  });
  it('prints keys the way keyboards do', () => {
    expect(['Digit1', 'KeyT', 'Shift+Digit3', 'Escape', 'F1'].map((k) => keyLabel(k))).toEqual(['1', 'T', '⇧3', 'Esc', 'F1']);
    expect(keyLabel('Shift+Tab', true)).toBe('Shift Tab');
  });
});

describe('ability tooltips', () => {
  it('fills in damage from current power, as the server would roll it', () => {
    const def = { ...ABILITIES.firebolt!, desc: 'Deals {dmg}.', effects: [{ t: 'damage' as const, base: 10, coeff: 1 }] };
    expect(tip(def, { power: 90, done: 1 })).toBe('Deals 94–106.');
    expect(tip(def, { power: 90, done: 0.9 })).toBe('Deals 85–95.');
  });
  it('leaves no placeholder behind in any ability', () => {
    for (const a of Object.values(ABILITIES)) expect(tip(a, { power: 20, done: 1 })).not.toMatch(/[{}]|NaN|undefined/);
  });
  it('adds up effects over time', () => {
    const t = AURAS.poison_arrow!.tick!, ticks = Math.floor(AURAS.poison_arrow!.durationMs / t.everyMs);
    expect(overTime(ABILITIES.poison_arrow!, { power: 20, done: 1 })).toBe(`Poison: ${Math.round(t.base + t.coeff * 20) * ticks} damage over 9 sec.`);
    expect(overTime(ABILITIES.savage_strike!, { power: 20, done: 1 })).toMatch(/^Deep Wound: \d+ damage over 6 sec\.$/);
    expect(overTime(ABILITIES.firebolt!, { power: 20, done: 1 })).toBeNull();
  });
  it('lists cost, cast time, range and cooldown', () => {
    expect(facts(ABILITIES.cleave!)).toEqual(['20 Rage', 'Instant']);
    expect(facts(ABILITIES.shield_bash!)).toEqual(['Instant', 'Melee', '10 sec cooldown']);
    expect(facts(ABILITIES.aimed_shot!)).toContain('1.4 sec cast');
  });
});

describe('items', () => {
  const item = (stats: ItemInstance['stats']): ItemInstance => ({ uid: 'a', base: 'sword', name: 'Blade', slot: 'weapon', rarity: 'common', ilvl: 1, stats });
  it('compares against what is worn', () => {
    expect(compareItems(item({ power: 5, hp: 4 }), item({ power: 3, hp: 9, crit: 0.01 }))).toEqual([{ k: 'power', d: 2 }, { k: 'hp', d: -5 }, { k: 'crit', d: -0.01 }]);
    expect(verdict(item({ power: 5 }), null)).toBe('better');
    expect(verdict(item({ power: 5 }), item({ power: 9 }))).toBe('worse');
    expect(verdict(item({ power: 5 }), item({ power: 5 }))).toBe('even');
  });
  it('signs numbers and shows crit in percent', () => {
    expect([statText('power', 4), statText('hp', -6), statText('crit', 0.013)]).toEqual(['+4', '−6', '+1.3%']);
  });
});

describe('threat', () => {
  const out: ThreatView = { tone: 'none', label: '', fill: 0 };
  const see = (o: Partial<ThreatInput>) => ({ ...threatView({ pct: 0, engaged: true, onMe: false, tank: false, melee: false, contested: true, ...o }, out) });
  it('reads the other way round for a tank', () => {
    expect(see({ tank: true, onMe: true, pct: 100 }).tone).toBe('good');
    expect(see({ tank: true, pct: 60 }).tone).toBe('danger');
    expect(see({ onMe: true, pct: 100 }).tone).toBe('danger');
    expect(see({ pct: 40 }).tone).toBe('calm');
  });
  it('warns before the pull, sooner in melee where 110% is enough', () => {
    expect(see({ pct: 90, melee: true }).tone).toBe('warn');
    expect(see({ pct: 90 }).tone).toBe('calm');
    expect(see({ pct: 104 }).tone).toBe('warn');
    expect(see({ pct: 130 }).fill).toBe(1);
  });
  it('does not cry aggro when I am alone, or when it is not fighting', () => {
    expect(see({ onMe: true, contested: false }).tone).toBe('calm');
    expect(see({ engaged: false, onMe: true }).tone).toBe('none');
  });
  it('colours plates by who is being attacked', () => {
    expect([aggroCue(false, false, true), aggroCue(true, true, false), aggroCue(true, true, true), aggroCue(true, false, true), aggroCue(true, false, false)])
      .toEqual(['idle', 'mine', 'mineGood', 'loose', 'other']);
  });
});

describe('hotbar sweep', () => {
  const out: Sweep = { p: 0, left: 0, cooling: false };
  const at = (o: object) => ({ ...sweepOf({ srv: 1000, gcd: true, gcdStart: 0, gcdEnd: 0, cdEnd: 0, cdMs: 5000, ...o }, out) });
  it('shows whichever clock ends later', () => {
    expect(at({ gcdStart: 500, gcdEnd: 1500 })).toEqual({ p: 0.5, left: 0, cooling: false });
    const cooling = at({ gcdStart: 500, gcdEnd: 1500, cdEnd: 5000 });
    expect(cooling).toMatchObject({ left: 4000, cooling: true });
    expect(cooling.p).toBeCloseTo(0.2);
    expect(at({ gcdStart: 500, gcdEnd: 1500, cdEnd: 1200 }).cooling).toBe(false);
    expect(at({ gcd: false, gcdStart: 500, gcdEnd: 1500 }).p).toBe(1);
  });
});

describe('error line', () => {
  it('names what is missing and stays silent for mashing', () => {
    expect(failText('resource', 'Cleave', 'Rage', 1)).toBe('Not enough Rage');
    expect(failText('level', 'Volley', 'Focus', 2)).toBe('Volley unlocks at level 2');
    expect(failText('gcd', 'Cleave', 'Rage', 1)).toBeNull();
  });
  it('rate-limits repeats but lets a new message through', () => {
    const l: ErrorLine = { text: '', at: -1e9 };
    expect([gate(l, 'Out of range', 0), gate(l, 'Out of range', 200), gate(l, 'Out of range', 950), gate(l, 'No target', 1000), gate(l, 'No target', 5000)])
      .toEqual(['show', 'drop', 'nudge', 'show', 'show']);
  });
});

describe('bars and scale', () => {
  it('drops at once, leaves the lost part standing, then drains it', () => {
    const s = { shown: 1, ghost: 1, hold: 0 };
    stepGauge(s, 0.6, 0.016);
    expect(s.shown).toBe(0.6);
    expect(s.ghost).toBe(1);
    for (let i = 0; i < 240; i++) stepGauge(s, 0.6, 0.016);
    expect(s.ghost).toBe(0.6);
    stepGauge(s, 1, 0.016);
    expect(s.shown).toBeGreaterThan(0.6);
    expect(s.shown).toBeLessThan(1);
  });
  it('keeps draining under steady fire', () => {
    const s = { shown: 1, ghost: 1, hold: 0 };
    for (let i = 0; i < 120; i++) stepGauge(s, 1 - i * 0.005, 0.016);
    expect(s.ghost - s.shown).toBeLessThan(0.25);
  });
  it('always leaves room for the bottom row', () => {
    for (const [w, h] of [[1024, 768], [1280, 720], [1920, 1080], [2560, 1440], [3440, 1440]] as const) {
      for (const user of [0.7, 1, 1.4]) expect(w / hudScale(w, h, user)).toBeGreaterThanOrEqual(MIN_W - 0.01);
    }
    expect(hudScale(1280, 720, 1)).toBe(1);
    expect(hudScale(2560, 1440, 1)).toBeGreaterThan(1.4);
  });
  it('grades enemy levels', () => {
    expect([1, 4, 8, 11, 14].map((l) => consider(l, 8))).toEqual(['trivial', 'easy', 'even', 'hard', 'deadly']);
  });
});
