import { FRONT_PLAN, advance, deed, gist, homeOf, idsOf, newWar, nodeOf, pointOn, wireConvoys, wireLands, wireNode, type Deed, type NodeId, type WireTrouble } from '@frontier/shared/frontline';
import type { FrontView, GameContext } from '../../contracts.ts';
import type { SoundName } from '../bank.ts';
import type { Mixer } from '../mixer.ts';
import { createFrontAudio } from './index.ts';
import { bellOf } from './sites.ts';

/**
 * Dev only (audio-preview.html?world=frontline&mode=war&scene=...): the war itself, by its own rules, played through the real mixer so that it
 * can be measured. Nobody draws anything. `fight=1` puts blows over it, six in a second, as somebody hears who stands in the middle of them.
 */
type Set = { me: { x: number; y: number; z: number; state: string }; war: { nodes: Record<NodeId, { ready?: number; phase: string; camps: { men: number }[]; contest: { left: number } | null }>; convoys: { kind: string; way: number; from: NodeId; at: number; ours: boolean }[] }; do(d: Deed): void; /** The rules alone, so many seconds. */ skip(seconds: number): void; blow(): void; /** A war gate on the first ground for one, at this stage; null: it is down. */ raise(stage: number | null): void; /** One in the gate falls. */ ward(): void };
interface Scene { seconds: number; set(s: Set): void; /** Seconds into it. */ step?(s: Set, t: number): void }
const near = nodeOf(FRONT_PLAN, FRONT_PLAN.nodes.filter((n) => n.ring === 1)[1]!.id), id = near.id, home = homeOf(FRONT_PLAN), RIFT = FRONT_PLAN.wilds.find((w) => w.kind === 'rift')!;
const stand = (s: Set, x: number, z: number): void => { s.me.x = x; s.me.z = z; };
const clear = (s: Set): void => { near.camps.forEach((_, camp) => { while (s.war.nodes[id].camps[camp]!.men > 0) s.do({ t: 'camp', node: id, camp }); }); s.do({ t: 'captain', node: id }); };
const HITS: readonly SoundName[] = ['hit_armor', 'hit_flesh', 'swing_light', 'hit_heavy', 'arrow_hit', 'hit_flesh', 'fire_hit', 'swing_heavy', 'shield_slam', 'hit_armor', 'crit', 'hurt'];

export const WAR_SCENES: Readonly<Record<string, Scene>> = {
  horn: { seconds: 11, set(s) { stand(s, home.x + 320, home.z - 80); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.blow(); } },
  bell: { seconds: 24, set(s) { const b = bellOf(id); stand(s, b.x + 55, b.z); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.war.nodes[id].ready = 1; } },
  wave: { seconds: 42, set(s) { stand(s, near.banner.x + 5, near.banner.z); clear(s); s.skip(2); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.do({ t: 'plant', node: id }); } },
  taken: { seconds: 14, set(s) { stand(s, near.banner.x + 5, near.banner.z); clear(s); s.do({ t: 'plant', node: id }); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.do({ t: 'phase', node: id, to: 'staging' }); } },
  lost: { seconds: 9, set(s) { stand(s, near.banner.x + 30, near.banner.z); s.do({ t: 'phase', node: id, to: 'front' }); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.do({ t: 'phase', node: id, to: 'enemy' }); } },
  wagon: { seconds: 100, set(s) { s.do({ t: 'phase', node: id, to: 'staging' }); for (let i = 0; i < 900 && !s.war.convoys.some((c) => c.kind === 'pioneers'); i++) s.skip(1); const c = s.war.convoys.find((q) => q.kind === 'pioneers')!, p = pointOn(FRONT_PLAN, c.way, c.from, c.at + 105); stand(s, p.x + 5, p.z); } },
  yard: { seconds: 40, set(s) { stand(s, home.yard.x + 14, home.yard.z); s.do({ t: 'phase', node: id, to: 'staging' }); s.skip(3); } },
  wargate: { seconds: 60, set(s) { stand(s, RIFT.x + 18, RIFT.z); }, step(s, t) { for (const [at, stage] of [[1, 0], [18, 1], [35, 2], [52, null]] as const) if (Math.abs(t - at) < 0.009) s.raise(stage); } },
  portal: { seconds: 30, set(s) { stand(s, FRONT_PLAN.portal.x + 14, FRONT_PLAN.portal.z); } },
  village: { seconds: 60, set(s) { stand(s, near.banner.x + 75, near.banner.z); } },
  high: { seconds: 40, set(s) { const n = FRONT_PLAN.nodes.find((q) => q.ring === 3)!; stand(s, n.x, n.z); } },
  gate: { seconds: 8, set(s) { stand(s, near.banner.x + 20, near.banner.z); }, step(s, t) { if (Math.abs(t - 1) < 0.009) s.ward(); } },
};

export function warBench(name: string, mix: Mixer, o: { fight: boolean; random: () => number; duck(amount: number, seconds: number): void }): { step(t: number, dt: number): void; heard: Record<string, number>; me: { x: number; y: number; z: number } } {
  const scene = WAR_SCENES[name]!; let war = newWar(FRONT_PLAN, 0, 3), ms = 0, second = 0, blow = 0, front: FrontView | null = null; let trouble: WireTrouble[] = []; const horns: ((ev: unknown) => void)[] = [], heard: Record<string, number> = {};
  const tell = (): void => { const old = front; front = { nodes: new Map(idsOf(FRONT_PLAN).map((n) => { const w = wireNode(FRONT_PLAN, war, n), had = old?.nodes.get(n); return [n, had && gist(had) === gist(w) ? had : { ...w, at: ms }] as const; })), lands: wireLands(war), convoys: wireConvoys(war), convoysAt: ms, pickets: new Map(), mine: new Map() }; };
  const me = { id: 1, x: 0, y: 0, z: 0, state: o.fight ? 'combat' : 'idle' }, state = { me, zone: 'continent', get front() { return front; }, squad: { squad: null, again: 0, at: 0 }, entities: new Map([[1, me]]), get trouble() { return trouble; } };
  const set: Set = { me, get war() { return war; }, do(d) { war = deed(FRONT_PLAN, war, d).war; tell(); }, skip(n) { for (let i = 0; i < n; i++) { ms += 1000; war = advance(FRONT_PLAN, war, { now: ms, online: 1 }).war; } tell(); }, blow() { for (const h of horns) h({ e: 'horn', id: 1 }); }, ward() { const n = front!.nodes.get(id)!, m = new Map(front!.nodes); m.set(id, { ...n, inside: 'ward' }); front = { ...front!, nodes: m }; audio.update(0.001); front = { ...front, nodes: new Map(m).set(id, n) }; }, raise(stage) { trouble = stage === null ? [] : [{ id: 9, kind: 'rift', place: RIFT.id, node: RIFT.near, stage, left: 3, of: 3 }]; } };
  tell(); scene.set(set); tell();
  const count: Mixer = { ...mix, get voices() { return mix.voices; }, play(n, q) { heard[n] = (heard[n] ?? 0) + 1; return mix.play(n, q); } };
  const audio = createFrontAudio({ state, bus: { on: (e: string, fn: (ev: unknown) => void) => { if (e === 'horn') horns.push(fn); return () => {}; } }, groundHeight: () => 0 } as unknown as GameContext, count, { warm() {}, duck: o.duck, random: o.random, wall: () => ms });
  return { heard, me, step(t, dt) {
    ms += dt * 1000; if ((second += dt) >= 1) { second -= 1; war = advance(FRONT_PLAN, war, { now: ms, online: 1, acted: { [id]: { foes: 0, friends: 1 } } }).war; tell(); }
    scene.step?.(set, t); audio.update(dt);
    if (o.fight && t >= blow) { blow = t + 0.12 + 0.09 * o.random(); mix.play(HITS[Math.floor(o.random() * HITS.length)]!, { at: { x: me.x + 2, y: 1, z: me.z + 2 } }); }
  } };
}
export const WAR_SCENE_S = (name: string): number => WAR_SCENES[name]!.seconds;
