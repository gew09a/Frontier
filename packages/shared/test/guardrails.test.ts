import { describe, expect, it } from 'vitest';
import { checkGuardrails, trimDirective, type DMAction, type DMDirective, type GuardrailContext } from '../src/dm.ts';
import { initialNodeStates } from '../src/index.ts';

const world = (over: Partial<GuardrailContext> = {}): GuardrailContext => {
  const states = initialNodeStates();
  states.stonewake.tier = 2;
  return { gameDay: 30, states, activePlayers: 10, wipeRate: 0.2, activeSieges: [], recentSieges: [], worldBossAlive: false, avgLevel: 8, affixedNodes: [], lastBossDay: null, ...over };
};
const plan = (actions: DMAction[], tension: DMDirective['tension'] = 'rising'): DMDirective => ({ version: 1, summary: 's', tension, reasoning: 'r', actions });
const rules = (actions: DMAction[], ctx = world(), tension?: DMDirective['tension']): string[] => checkGuardrails(plan(actions, tension), ctx).map((v) => v.rule);

const siege: DMAction = { type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'r' };
const boss: DMAction = { type: 'spawn_world_boss', node: 'stonewake', name: 'Morghul' };
const affix = (node: 'stonewake' | 'highmoor' | 'millbrook' | 'dawnhold', kind: 'swift' | 'burning' | 'armored' | 'frenzied', days = 2): DMAction => ({ type: 'set_mob_affix', node, affix: kind, days });
const forces = (from: 'broken_spire' | 'cinder_throne', to: 'stonewake' | 'highmoor' | 'grimwatch', strength: number): DMAction => ({ type: 'move_forces', from, to, strength });

describe('guardrails', () => {
  it('let a sound plan through', () => {
    expect(rules([siege, { type: 'spawn_siege_quest', node: 'stonewake', template: 'clear', title: 'Clear them', flavor: 'f' }, forces('broken_spire', 'highmoor', 2), affix('highmoor', 'burning')])).toEqual([]);
  });

  it('nothing hot in a breather or an aftermath', () => {
    for (const hot of [siege, boss, affix('stonewake', 'frenzied'), forces('broken_spire', 'highmoor', 2), { type: 'upgrade_stronghold', node: 'broken_spire' } as DMAction]) {
      expect(rules([hot], world(), 'breather'), hot.type).toContain('tension');
      expect(rules([hot], world(), 'aftermath'), hot.type).toContain('tension');
      expect(rules([hot], world(), 'rising'), hot.type).not.toContain('tension');
    }
    expect(rules([affix('stonewake', 'swift'), forces('broken_spire', 'highmoor', 1), { type: 'publish_rumor', node: 'dawnhold', text: 'x' }], world(), 'breather')).toEqual([]);
  });

  it('scale with the population', () => {
    expect(rules([{ ...siege, intensity: 2 } as DMAction], world({ activePlayers: 4 }))).toContain('population');
    expect(rules([boss], world({ activePlayers: 2 }))).toContain('population');
    expect(rules([forces('broken_spire', 'highmoor', 2), forces('broken_spire', 'stonewake', 1)], world({ activePlayers: 1 }))).toContain('population');
    expect(rules([affix('stonewake', 'swift', 7)], world({ activePlayers: 1 }))).toContain('population');
  });

  it('two roads are two moves, the same road twice is a duplicate', () => {
    expect(rules([forces('broken_spire', 'highmoor', 1), forces('broken_spire', 'stonewake', 1)])).toEqual([]);
    expect(rules([forces('broken_spire', 'highmoor', 1), forces('broken_spire', 'highmoor', 1)])).toEqual(['duplicate']);
  });

  it('give breathing room after sieges and bosses', () => {
    expect(rules([siege], world({ recentSieges: [{ node: 'millbrook', endedDay: 28 }] }))).toContain('breathing_room');
    expect(rules([siege], world({ recentSieges: [{ node: 'stonewake', endedDay: 24 }] }))).toEqual(['same_node']);
    expect(rules([boss], world({ lastBossDay: 28 }))).toContain('breathing_room');
    expect(rules([boss], world({ worldBossAlive: true }))).toContain('one_boss');
  });

  it('go easy on players who keep dying, and on beginners', () => {
    const hard = world({ wipeRate: 0.8 });
    for (const a of [siege, boss, affix('stonewake', 'burning')]) expect(rules([a], hard), a.type).toContain('struggling');
    expect(rules([affix('stonewake', 'swift')], hard)).toEqual([]);
    const young = world({ avgLevel: 2 });
    expect(rules([{ ...boss, node: 'dawnhold' } as DMAction], young)).toContain('starter');
    expect(rules([affix('dawnhold', 'frenzied')], young)).toContain('starter');
  });

  it('limit how many places are changed at once', () => {
    expect(rules([affix('highmoor', 'swift')], world({ affixedNodes: ['stonewake', 'millbrook'] }))).toEqual(['too_many_affixes']);
    expect(rules([affix('millbrook', 'armored')], world({ affixedNodes: ['stonewake', 'millbrook'] }))).toEqual([]);
  });

  it('trimming removes what broke a rule and whatever depended on it', () => {
    const { directive, removed } = trimDirective(plan([{ ...siege, intensity: 3 } as DMAction, { type: 'spawn_siege_quest', node: 'stonewake', template: 'supply', title: 'Bread', flavor: 'f' }, { type: 'publish_rumor', node: 'dawnhold', text: 'x' }]), world());
    expect(directive.actions.map((a) => a.type)).toEqual(['publish_rumor']);
    expect(removed.map((v) => v.rule)).toEqual(['population', 'no_siege']);
    expect(checkGuardrails(directive, world())).toEqual([]);
  });
});
