import { NODES, NODE_IDS, neighbors, type NodeId } from '@frontier/shared';
import { checkGuardrails, dmDirectiveSchema, worldTelemetrySchema, type DMAction, type WorldTelemetrySnapshot } from '@frontier/shared/dm';
import { describe, expect, it } from 'vitest';
import { composeDirective, contextOf, draft } from '../src/dm/mock.ts';
import { clearRate, wipeRate, windowStart } from '../src/dm/telemetry.ts';

/** The mock dungeon master: does it read the room, and does it know the rules? */
type Node = WorldTelemetrySnapshot['nodes'][number];
interface Case { day?: number; active?: number; kills?: number; deaths?: number; nodes?: Partial<Record<NodeId, Partial<Node>>>; active_siege?: Partial<WorldTelemetrySnapshot['sieges']['active'][number]>; recent?: WorldTelemetrySnapshot['sieges']['recent']; past?: [tension: string, status?: string][]; level?: number; effects?: WorldTelemetrySnapshot['effects']; bossDay?: number }

function snapshot(c: Case = {}): WorldTelemetrySnapshot {
  const { kills = 100, deaths = 3, active = 6, day = 20 } = c;
  return worldTelemetrySchema.parse({
    version: 1, takenAt: '2026-12-22T00:00:00.000Z', gameDay: day,
    population: { online: Math.min(active, 2), active24h: active, active7d: active + 2, avgLevel: c.level ?? 7, byClass: { warrior: active } },
    nodes: NODE_IDS.map((id) => {
      const { name, kind, start } = NODES[id];
      return { id, name, kind, owner: start.owner, tier: start.tier, xp: 0, stronghold: start.stronghold, pressure: 0, ruined: false, neighbors: neighbors(id), traffic: kind === 'heartland' ? 0 : 60, growth: 0, ...c.nodes?.[id] };
    }),
    effects: c.effects ?? [], lastBossDay: c.bossDay ?? null,
    combat: { kills, deaths, wipeRate: wipeRate(kills, deaths), clearRate: 1, bossKills: 0, strongholdsRazed: 0 },
    quests: { accepted: 10, completed: 8, byKind: {} },
    sieges: { active: c.active_siege ? [{ node: 'stonewake', stage: 'skirmish', meter: 0, days: 2, intensity: 1, ...c.active_siege }] : [], recent: c.recent ?? [] },
    history: (c.past ?? []).map(([tension, status = 'APPROVED'], i) => ({ day: i, tension, summary: 'Earlier.', status, outcome: null, note: null })),
  });
}
const has = (actions: readonly DMAction[], type: DMAction['type'], more: object = {}): boolean => actions.some((a) => a.type === type && Object.entries(more).every(([k, v]) => a[k as keyof DMAction] === v));
const HOSTILE = new Set<DMAction['type']>(['move_forces', 'build_stronghold', 'upgrade_stronghold', 'declare_siege', 'escalate_siege', 'spawn_world_boss', 'set_mob_affix']);
const town = (tier: Node['tier'], traffic = 60): Partial<Node> => ({ owner: 'player', tier, traffic });

describe('what it does about what it sees', () => {
  const cases: [what: string, c: Case, tension: string, wants: (a: DMAction[]) => boolean][] = [
    ['an empty server is left in peace', { active: 0, kills: 0, deaths: 0, past: [['rising']], nodes: { stonewake: town(2) } }, 'breather', (a) => !a.some((x) => HOSTILE.has(x.type)) && has(a, 'publish_rumor')],
    ['players who die a lot get help, not enemies', { kills: 60, deaths: 30, past: [['rising']], nodes: { stonewake: town(2) } }, 'breather', (a) => !a.some((x) => HOSTILE.has(x.type)) && has(a, 'set_loot_modifier')],
    ['a new world starts with a threat on the horizon', {}, 'rising', (a) => has(a, 'move_forces') && !has(a, 'build_stronghold') && !has(a, 'upgrade_stronghold')],
    ['an enemy without a single stronghold gets one', { nodes: { broken_spire: { owner: 'neutral', stronghold: 0 } } }, 'rising', (a) => has(a, 'build_stronghold')],
    ['a stronghold that has gathered its strength grows', { nodes: { broken_spire: { owner: 'ai', stronghold: 1, growth: 100 } } }, 'rising', (a) => has(a, 'upgrade_stronghold', { node: 'broken_spire' })],
    ['ground under full pressure falls', { nodes: { grimwatch: { pressure: 100 } } }, 'rising', (a) => has(a, 'build_stronghold', { node: 'grimwatch' })],
    ['after rising comes the siege', { past: [['breather'], ['rising']], nodes: { stonewake: town(2) } }, 'climax', (a) => has(a, 'declare_siege', { node: 'stonewake', intensity: 2 }) && has(a, 'spawn_siege_quest', { node: 'stonewake' })],
    ['few players get a small siege', { active: 3, past: [['rising']], nodes: { stonewake: town(3) } }, 'climax', (a) => has(a, 'declare_siege', { intensity: 1 })],
    ['a siege that was turned down comes back smaller', { past: [['rising'], ['climax', 'REJECTED']], nodes: { stonewake: town(2) } }, 'climax', (a) => has(a, 'declare_siege', { intensity: 1 })],
    ['turned down twice, it backs off', { past: [['rising'], ['climax', 'REJECTED'], ['climax', 'REJECTED']], nodes: { stonewake: town(2) } }, 'breather', (a) => !a.some((x) => HOSTILE.has(x.type))],
    ['no town to besiege: a hunt is the climax', { past: [['rising']] }, 'climax', (a) => has(a, 'spawn_world_boss') && !has(a, 'declare_siege')],
    ['after the climax comes calm', { past: [['rising'], ['climax']] }, 'breather', (a) => !a.some((x) => HOSTILE.has(x.type))],
    ['after the aftermath too', { past: [['climax'], ['aftermath']] }, 'breather', (a) => has(a, 'set_loot_modifier')],
    ['and then it starts again', { past: [['aftermath'], ['breather']] }, 'rising', (a) => a.some((x) => HOSTILE.has(x.type))],
    ['a won siege is celebrated', { recent: [{ node: 'stonewake', outcome: 'victory', endedDay: 19, finalMeter: 40 }], past: [['climax']] }, 'aftermath', (a) => has(a, 'set_loot_modifier', { node: 'stonewake' }) && !a.some((x) => HOSTILE.has(x.type))],
    ['a lost town is worth going back to', { recent: [{ node: 'stonewake', outcome: 'defeat', endedDay: 18.5, finalMeter: -100 }], nodes: { stonewake: { ruined: true } } }, 'aftermath', (a) => has(a, 'set_loot_modifier', { node: 'stonewake' }) && !a.some((x) => HOSTILE.has(x.type))],
    ['defenders about to lose get errands', { active_siege: { meter: -60, stage: 'assault' }, nodes: { stonewake: town(2) } }, 'climax', (a) => has(a, 'spawn_siege_quest', { template: 'supply' }) && !has(a, 'escalate_siege')],
    ['defenders who win easily get more to do', { active_siege: { meter: 50 }, nodes: { stonewake: town(2) } }, 'rising', (a) => has(a, 'escalate_siege', { node: 'stonewake' })],
    ['but not more than they can take', { active: 3, active_siege: { meter: 50 }, nodes: { stonewake: town(2) } }, 'rising', (a) => !has(a, 'escalate_siege') && has(a, 'spawn_siege_quest')],
    ['nor while they are struggling', { kills: 60, deaths: 30, active_siege: { meter: 50 }, nodes: { stonewake: town(2) } }, 'rising', (a) => !has(a, 'escalate_siege')],
    ['an even siege gets variety', { active_siege: { meter: 5 }, nodes: { stonewake: town(2) } }, 'rising', (a) => has(a, 'spawn_siege_quest') && has(a, 'set_mob_affix')],
    ['a siege nobody came to is followed by a rest', { recent: [{ node: 'stonewake', outcome: 'stalemate', endedDay: 19, finalMeter: -10 }], past: [['climax']] }, 'aftermath', (a) => !a.some((x) => HOSTILE.has(x.type))],
    ['two bored players get livelier enemies, not a boss', { active: 2, kills: 400, deaths: 0, past: [['breather']] }, 'rising', (a) => !has(a, 'spawn_world_boss') && has(a, 'set_mob_affix')],
    ['nor does a boss come twice in a week', { kills: 400, deaths: 0, bossDay: 18, past: [['breather']] }, 'rising', (a) => !has(a, 'spawn_world_boss') && has(a, 'set_mob_affix')],
    ['beginners are spared the nasty kinds', { level: 2, kills: 400, deaths: 0, nodes: { dawnhold: { traffic: 900 } }, past: [['breather']] }, 'rising', (a) => a.every((x) => x.type !== 'set_mob_affix' || x.node !== 'dawnhold' || ['swift', 'armored'].includes(x.affix))],
    ['enemies that are changed in two places already are left at that', { kills: 400, deaths: 0, effects: [{ node: 'stonewake', kind: 'affix', affix: 'swift', daysLeft: 1 }, { node: 'highmoor', kind: 'affix', affix: 'armored', daysLeft: 1 }], past: [['breather']] }, 'rising', (a) => a.every((x) => x.type !== 'set_mob_affix' || ['stonewake', 'highmoor'].includes(x.node))],
    ['boredom calls for a boss', { kills: 400, deaths: 0, past: [['breather']] }, 'rising', (a) => has(a, 'spawn_world_boss') && has(a, 'set_mob_affix')],
    ['a runaway town has soldiers sent its way', { nodes: { highmoor: town(4) }, past: [['breather']] }, 'rising', (a) => has(a, 'move_forces')],
    ['a runaway town is the one that is besieged', { nodes: { highmoor: town(4, 20), stonewake: town(1, 300) }, past: [['rising']] }, 'climax', (a) => has(a, 'declare_siege', { node: 'highmoor' })],
    ['a neglected place gets a reason to go there', { nodes: { amberfield: { traffic: 0 }, dawnhold: { traffic: 500 } }, past: [['breather']] }, 'rising', (a) => has(a, 'set_loot_modifier', { node: 'amberfield' }) && has(a, 'publish_rumor', { node: 'amberfield' })],
  ];
  it.each(cases)('%s', (_, c, tension, wants) => {
    // Whatever the dice say.
    for (let seed = 0; seed < 25; seed++) {
      const d = composeDirective(snapshot(c), `seed-${seed}`);
      expect(d.tension).toBe(tension);
      expect(wants(d.actions), JSON.stringify(d, null, 1)).toBe(true);
    }
  });
});

describe('manners', () => {
  /** Worlds nobody designed. */
  function* worlds(): Generator<WorldTelemetrySnapshot> {
    let x = 7;
    const n = (max: number): number => { x = (x * 48271) % 2147483647; return x % max; };
    for (let i = 0; i < 400; i++) {
      const nodes: Case['nodes'] = {};
      for (const id of NODE_IDS) {
        if (NODES[id].kind === 'heartland') continue;
        const ai = NODES[id].kind === 'frontier' && n(2) === 0;
        nodes[id] = { owner: ai ? 'ai' : n(4) === 0 ? 'neutral' : 'player', tier: 0, stronghold: ai ? 1 + n(3) : 0, traffic: n(300), growth: ai && n(3) === 0 ? 100 : 0, pressure: !ai && n(3) === 0 ? 100 : n(90) };
        if (nodes[id].owner === 'player') nodes[id].tier = n(5);
      }
      const tension = (): string => ['breather', 'rising', 'climax', 'aftermath'][n(4)]!, status = (): string => (n(4) === 0 ? 'REJECTED' : 'APPROVED');
      yield snapshot({
        day: 1 + n(900) / 7, active: n(40), kills: n(500), deaths: n(60), nodes, past: [[tension(), status()], [tension(), status()]],
        level: 1 + n(20), ...(n(3) === 0 ? { bossDay: 0.2 } : {}),
        effects: n(2) === 0 ? [{ node: 'stonewake', kind: 'affix', affix: 'swift', daysLeft: 1 }, ...(n(2) === 0 ? [{ node: 'millbrook' as const, kind: 'affix', affix: 'burning', daysLeft: 2 }] : []), ...(n(3) === 0 ? [{ node: 'grimwatch' as const, kind: 'boss', affix: null, daysLeft: 2 }] : [])] : [],
        recent: n(3) === 0 ? [{ node: 'highmoor', outcome: (['victory', 'defeat', 'stalemate'] as const)[n(3)]!, endedDay: 0.5, finalMeter: 0 }] : [],
        ...(n(3) === 0 ? { active_siege: { node: 'stonewake', meter: n(200) - 100, stage: ['buildup', 'skirmish', 'assault', 'climax'][n(4)]!, intensity: 1 + n(3) } } : {}),
      });
    }
  }

  it('always says something valid, within the rules, that a person can read', () => {
    let i = 0;
    for (const s of worlds()) {
      const d = composeDirective(s, `w${i++}`);
      expect(dmDirectiveSchema.safeParse(d).error?.issues ?? []).toEqual([]);
      // Not because something was removed: it had no such ideas in the first place.
      expect(checkGuardrails(draft(s, `w${i - 1}`), contextOf(s)), JSON.stringify(d)).toEqual([]);
      expect(checkGuardrails(d, contextOf(s))).toEqual([]);
      expect(d.actions.length).toBeGreaterThan(0);
      expect(JSON.stringify(d)).not.toMatch(/\{[nm]\}|undefined|NaN|null|\s{2}/);
      expect(d.actions.filter((a) => a.type === 'publish_rumor').length).toBeGreaterThan(0);
    }
  });

  it('gives the same answer to the same snapshot, and does not repeat itself from week to week', () => {
    const s = snapshot({ past: [['rising']], nodes: { stonewake: town(2) } });
    expect(composeDirective(s, 'a')).toEqual(composeDirective(structuredClone(s), 'a'));
    const texts = new Set(Array.from({ length: 40 }, (_, i) => composeDirective(s, `week-${i}`).actions.map((a) => ('text' in a ? a.text : 'title' in a ? a.title : '')).join('|')));
    expect(texts.size).toBeGreaterThan(8);
  });
});

describe('how the numbers are made', () => {
  it('one early death is no massacre, and many are', () => {
    expect(wipeRate(0, 0)).toBe(0);
    expect(wipeRate(0, 1)).toBeLessThan(0.3);
    expect(wipeRate(300, 10)).toBeLessThan(0.3);
    expect(wipeRate(50, 40)).toBeGreaterThan(0.8);
  });
  it('hard fights won, of all there were', () => {
    expect([clearRate(0, 0), clearRate(3, 1), clearRate(0, 5)]).toEqual([1, 0.75, 0]);
  });
  it('a window is never shorter than a game day or an hour', () => {
    const now = 1e12, hour = 3_600_000;
    expect(windowStart(now, null, hour).getTime()).toBe(0);
    expect(windowStart(now, new Date(now - 1000), 24 * hour).getTime()).toBe(now - 24 * hour);
    expect(windowStart(now, new Date(now - 1000), 60_000).getTime()).toBe(now - hour);
    expect(windowStart(now, new Date(now - 90 * hour), hour).getTime()).toBe(now - 90 * hour);
  });
});
