import { Worker } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { TICK_MS, type ServerMsg, type TreeId } from '@frontier/shared';
import { FIELD, FIELD_ORDER, bossOf, fieldLine, sizeFor, type BotSkill, type FoeChoice, type Kit, type ModeId, type Report } from '@frontier/shared/proving';
import { createWorld, spawnPlayer, tickWorld } from '../../../packages/server/src/sim/world.ts';
import { openProving } from '../../../packages/server/src/world/proving/mode.ts';

/** One fight on the field, by the same match, the same enemies and the same bots as in the game. solo.ts and bosses.ts ask for many of them. */
export interface FieldFight { mode: ModeId; /** The first five at most; left out: the usual ones. */ line?: Kit[]; power: number; foes: FoeChoice; seed: number; skill: BotSkill; /** No longer than this, s: for what is only to be tried. */ most?: number; /** Instead of what the table says (proving/bosses.ts). */ blows?: number; health?: number }
export interface FieldOutcome { won: boolean; why: string; seconds: number; /** Of the first boss or the first enemy, when it was over. */ foeLeft: number; /** Of everybody together, of those who began. */ healthLeft: number; fallen: number; wave: number; msPerTick: number; foes: { id: number; name: string }[]; reports: (Report & { tree: TreeId })[] }

export function fieldFight(f: FieldFight): FieldOutcome {
  if (f.blows !== undefined || f.health !== undefined) { const people = Number(f.mode.slice(5)), size = sizeFor(bossOf(f.foes.boss), people); Object.assign(size, { blows: f.blows ?? size.blows, health: f.health ?? size.health }); }
  const world = createWorld([FIELD], f.seed, 1000), zone = world.startZone, proving = openProving(world, zone), eye = spawnPlayer(zone, 'eye', 'warrior');
  proving.enter(eye);
  const first = f.line ?? FIELD_ORDER.map((k) => ({ ...k, power: f.power }));
  for (const msg of [{ do: 'side', side: null }, { do: 'mode', mode: f.mode }, { do: 'bots', fill: true, skill: f.skill, lineUp: [first, first] }, { do: 'foes', foes: f.foes }, { do: 'start' }] as const) proving.ask(eye, { t: 'proving', ...msg } as Parameters<typeof proving.ask>[1]);
  let told: Extract<ServerMsg, { t: 'provingReport' }> | null = null, wave = 1, ticks = 0, foeLeft = 1, healthLeft = 1; const at = performance.now();
  while (!told) {
    tickWorld(world, world.now + TICK_MS); ticks++;
    for (const q of zone.faults.splice(0)) throw new Error(`${q.what} failed`, { cause: q.err });
    zone.events.length = 0;
    if (proving.state.wave) wave = proving.state.wave.n;
    for (const m of eye.outbox.splice(0)) if (m.t === 'provingReport') told = m;
    for (const p of zone.players.values()) p.outbox.length = 0;
    if (f.most && ticks * TICK_MS > f.most * 1000) break;
  }
  const mine = proving.state.people.filter((p) => p.side === 0).map((p) => zone.players.get(p.id)!), foe = [...zone.enemies.values()].sort((a, b) => b.stats.maxHp - a.stats.maxHp)[0];
  foeLeft = foe && foe.state !== 'dead' ? foe.hp / foe.stats.maxHp : 0;
  healthLeft = mine.reduce((s, p) => s + Math.max(0, p.hp) / p.stats.maxHp, 0) / Math.max(1, mine.length);
  const state = proving.state.people;
  return { won: told?.end.winner === 0, why: told?.end.why ?? 'stopped', seconds: told ? told.end.ms / 1000 : ticks * TICK_MS / 1000, foeLeft, healthLeft, fallen: mine.filter((p) => p.state === 'dead').length, wave, msPerTick: (performance.now() - at) / ticks, foes: told?.foes ?? [], reports: (told?.reports ?? []).map((r) => ({ ...r, tree: state.find((q) => q.id === r.id)!.kit.tree })) };
}
/** All of them, over as many threads as there are, in the order they were asked for. */
export async function fieldFights(fights: readonly FieldFight[]): Promise<FieldOutcome[]> {
  const out = new Array<FieldOutcome>(fights.length), n = Math.min(fights.length, availableParallelism()); let next = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise<void>((done, fail) => {
    const w = new Worker(new URL('./fieldWorker.mjs', import.meta.url)); let mine = -1;
    const more = (): void => { if (next >= fights.length) { void w.terminate(); done(); return; } mine = next++; w.postMessage(fights[mine]); };
    w.on('message', (o: FieldOutcome) => { out[mine] = o; more(); }); w.on('error', fail); more();
  })));
  return out;
}
export const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
export const pct = (v: number): string => `${Math.round(v * 100)}%`.padStart(5);
export { fieldLine };
