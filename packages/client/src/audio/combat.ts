import type { ClientEntity, GameContext } from '../contracts.ts';
import type { BeatSink, Director, FireEvent, Flight, Warning } from '../render/vfx/director.ts';
import { abilityOf } from '../render/vfx/director.ts';
import { shapeSdf, toShapeSpace } from '../render/vfx/telegraphShape.ts';
import { soundDef, type SoundName } from './bank.ts';
import type { Graph } from './graph.ts';
import type { Mixer, Playing } from './mixer.ts';
import { AURA_SOUNDS, autoSwing, barkOf, deathOf, material, painOf, pitchOf, schoolHit, soundsFor, type AbilitySound } from './table.ts';

/** Everything a fight says out loud. Listens to the same beats as the effects. */
export interface CombatAudio { update(): void; dispose(): void }

const BARK_GAP_MS = 5000;
/** Nobody cries out at every blow. */
const PAIN_GAP_MS = 1700;
/** Distance outside a telegraph at which its warning still concerns me. */
const DANGER_M = 1.6;

interface CastVoice { id: number; abil: string; loop: boolean; voice: Playing | null; seen: number }

export function createCombatAudio(ctx: GameContext, mix: Mixer, graph: Graph, director: Director): CombatAudio {
  const { state, bus } = ctx;
  const casts: CastVoice[] = [];
  const barked = new Map<number, number>(), cried = new Map<number, number>();
  const incoming = new WeakSet<Flight | Warning>();
  let riser: { w: Warning; voice: Playing } | null = null;
  /** Called down by players: heard on the way, and where they land. */
  const strikes: { ev: FireEvent; heard: boolean; sound: AbilitySound }[] = [];
  let frame = 0;

  const get = (id: number | null): ClientEntity | null => (id === null ? null : state.entities.get(id) ?? null);
  const mine = (id: number): boolean => id === state.me?.id;
  const big = (e: ClientEntity | null): boolean => (e?.view?.radius ?? 0.5) > 0.8;
  /** Reused; the mixer reads it at once. */
  const spot = { x: 0, y: 0, z: 0 };
  const on = (e: ClientEntity | null): typeof spot | null => { if (!e) return null; spot.x = e.x; spot.y = e.y + 1; spot.z = e.z; return spot; };
  /** My own actions sit in the middle, a touch louder than the same thing done by others. */
  const from = (e: ClientEntity | null, name: SoundName, gain = 1, delay = 0, rate = 1): Playing | null =>
    e ? mix.play(name, { at: mine(e.id) ? null : on(e), gain: mine(e.id) ? gain : gain * 0.82, delay, rate }) : null;

  const sink: BeatSink = {
    press(abil) {
      const def = abilityOf(abil);
      // Steel answers the key before the swing does.
      if (def && def.school === 'physical' && def.castMs === 0) mix.play('gear', { gain: 1 });
    },
    release(ev, def) {
      const src = get(ev.src), s = soundsFor(ev.abil, def);
      if (s.release) from(src, s.release);
      else if (!def && src?.kind === 'player') { if (src.def === 'ranger') from(src, 'bow_loose', 0.62); else if (src.def === 'mage') from(src, 'arcane_tap'); }
      if (s.land && def?.area.k === 'aroundTarget' && !('telegraph' in def)) strikes.push({ ev, heard: false, sound: s });
      // Nothing swings when a dog is called.
      if (s.after && !s.swing && ev.abil !== 'volley') from(src, s.after[0], 1, s.after[1]);
      if (s.after && ev.abil === 'volley') { const t = get(ev.target); mix.play(s.after[0], { at: on(t), delay: s.after[1] }); }
      if (ev.abil === 'e_call_cinders' || ev.abil === 'e_call_dead') graph.duck(0.5, 1.2);
    },
    swing(ev: FireEvent, def) {
      const src = get(ev.src), s = soundsFor(ev.abil, def);
      if (!def && src) { from(src, autoSwing(src.def)); return; }
      if (s.swing) from(src, s.swing);
      if (s.after && s.swing) from(src, s.after[0], 1, s.after[1]);
    },
    contact(ev, def) {
      const s = soundsFor(ev.abil, def);
      if (!s.contact) return;
      from(get(ev.src), s.contact);
    },
    launch(f) { if (f.fire.hitAt - state.serverNow() > 260 && get(f.fire.src)?.def === 'ranger') from(get(f.fire.src), 'arrow_air', 1, 0.05); },
    fizzle(f, ev) { from(get(ev.src), 'fizzle'); const i = strikes.findIndex((k) => k.ev === ev); if (i >= 0) strikes.splice(i, 1); },
    hit(h) {
      const { ev, def } = h, dst = get(ev.dst), src = get(ev.src);
      if (!dst) return;
      if (ev.kind === 'dot') { from(dst, 'dot_tick'); return; }
      if (ev.immune) { from(dst, 'deflect'); return; }
      const s = soundsFor(ev.abil, def), telegraphed = def !== null && 'telegraph' in def;
      const gain = def ? 1 : 0.8;
      if (h.steady) from(dst, 'dot_tick', 1.2);
      else if (s.hit) from(dst, s.hit, gain);
      else if (def === null || s.material) {
        const elemental = schoolHit(ev.school);
        from(dst, elemental ?? (dst.meta.affix === 'armored' ? 'hit_slate' : material(dst.def)), gain);
        if (!def && (big(src) || src?.def === 'worldboss')) from(dst, 'hit_heavy', 0.9);
      } else if (telegraphed) from(dst, 'hit_heavy', 0.8);
      const pain = painOf(dst.def), t = performance.now();
      if (pain && dst.state !== 'dead' && t - (cried.get(dst.id) ?? -1e9) > PAIN_GAP_MS) { cried.set(dst.id, t); from(dst, pain, ev.crit ? 1 : 0.75, 0.03, pitchOf(dst.def)); }
      if (ev.crit) from(dst, 'crit', mine(ev.src) || mine(ev.dst) ? 1 : 0.45, 0.012);
      if (mine(ev.dst)) {
        // Weight follows what it cost me, so a scratch and a disaster do not sound alike.
        const share = Math.min(1, ev.amt / Math.max(1, dst.maxHp * 0.22));
        mix.play('hurt', { gain: 0.55 + 0.6 * share, rate: 1.12 - 0.24 * share });
      }
    },
    heal(ev) {
      const dst = get(ev.dst);
      if (ev.kind === 'hot') { from(dst, 'hot_tick'); return; }
      from(dst, 'heal', ev.crit ? 1.15 : 1);
    },
    warn(w) {
      const me = state.me;
      if (!me || me.state === 'dead' || riser) return;
      const local = { x: 0, z: 0 };
      toShapeSpace(me.x - w.ev.x, me.z - w.ev.z, w.ev.yaw, local);
      const sec = (w.ev.end - state.serverNow()) / 1000;
      if (sec < 0.25 || shapeSdf(w.ev.shape, local.x, local.z) > DANGER_M) return;
      const voice = mix.play('warn', { rate: 1.6 / sec });
      if (voice) riser = { w, voice };
    },
    warnLand(w) {
      if (riser?.w === w) { riser.voice.stop(0.05); riser = null; }
      const name = soundsFor(w.ev.abil, w.def).land ?? 'slam';
      spot.x = w.ev.x; spot.y = ctx.groundHeight(w.ev.x, w.ev.z); spot.z = w.ev.z;
      mix.play(name, { at: spot });
      graph.duck(0.6, 1);
    },
    warnStop(w) { if (riser?.w === w) { riser.voice.stop(0.12); riser = null; } },
  };

  /** Voices that live as long as a cast bar. Driven by state, like the effects. */
  const castVoices = (): void => {
    frame++;
    const now = state.serverNow();
    for (const e of state.entities.values()) {
      const c = e.isSelf ? state.cast : e.cast;
      if (!c || e.state === 'dead' || now > c.end + 100) continue;
      const s = soundsFor(c.abil, abilityOf(c.abil));
      if (!s.castLoop && !s.castOnce) continue;
      const p = Math.min(1, Math.max(0, (now - c.start) / Math.max(1, c.end - c.start)));
      let t: CastVoice | undefined;
      for (const x of casts) if (x.id === e.id && x.abil === c.abil) { t = x; break; }
      if (!t) {
        const name = s.castLoop ?? s.castOnce!, left = Math.max(0.2, (c.end - now) / 1000);
        const length = soundDef(name).len;
        t = { id: e.id, abil: c.abil, loop: s.castLoop !== undefined, voice: from(e, name, s.castLoop ? 0.5 : 1), seen: frame };
        if (!t.loop) t.voice?.set(1, length / left);
        casts.push(t);
      }
      t.seen = frame;
      if (t.loop) t.voice?.set(0.7 + 1.3 * p, 0.94 + 0.2 * p);
    }
    for (let i = casts.length - 1; i >= 0; i--) if (casts[i]!.seen !== frame) { casts[i]!.voice?.stop(0.09); casts.splice(i, 1); }
  };

  /** Things that are heard shortly before they arrive. */
  const approach = (): void => {
    const now = state.serverNow();
    for (const f of director.flights) {
      const inc = f.landed === 0 && !incoming.has(f) ? soundsFor(f.fire.abil, f.def).incoming : undefined;
      if (inc && now >= f.fire.hitAt - inc[1]) { incoming.add(f); from(get(f.fire.target), inc[0]); }
    }
    for (const w of director.warnings) {
      const inc = w.state === 'warn' && !incoming.has(w) ? soundsFor(w.ev.abil, w.def).incoming : undefined;
      if (inc && now >= w.ev.end - inc[1]) { incoming.add(w); spot.x = w.ev.x; spot.y = 2; spot.z = w.ev.z; mix.play(inc[0], { at: spot }); }
    }
    for (let i = strikes.length - 1; i >= 0; i--) {
      const k = strikes[i]!, { incoming: inc, land } = k.sound, { ev } = k;
      spot.x = ev.x; spot.y = 2; spot.z = ev.z;
      if (inc && !k.heard && now >= ev.hitAt - inc[1]) { k.heard = true; mix.play(inc[0], { at: spot }); }
      if (now < ev.hitAt) continue;
      spot.y = ctx.groundHeight(ev.x, ev.z);
      mix.play(land!, { at: spot, gain: mine(ev.src) ? 1 : 0.82 });
      if (mine(ev.src)) graph.duck(0.6, 0.8);
      strikes.splice(i, 1);
    }
  };

  const offs = [
    director.listen(sink),
    bus.on('castStop', (ev) => {
      if (ev.reason !== 'interrupted' && ev.reason !== 'stunned') return;
      if (ev.by !== undefined && mine(ev.by)) { mix.play('interrupt'); graph.duck(0.5, 0.6); } else from(get(ev.src), 'interrupt_far');
    }),
    bus.on('aggro', (ev) => {
      const e = get(ev.id), name = e ? barkOf(e.def) : null, now = performance.now();
      if (!e || !name || now - (barked.get(ev.id) ?? -1e9) < BARK_GAP_MS) return;
      barked.set(ev.id, now);
      from(e, name, 1, 0, pitchOf(e.def));
    }),
    bus.on('aura', (ev) => {
      const s = AURA_SOUNDS[ev.aura], name = ev.on ? s?.on : s?.off;
      if (name) from(get(ev.dst), name);
    }),
    bus.on('death', (ev) => {
      const e = get(ev.id);
      barked.delete(ev.id); cried.delete(ev.id);
      if (mine(ev.id)) { mix.play('death_player'); graph.duck(0.7, 3); } else if (e) from(e, deathOf(e.def), 1, 0, pitchOf(e.def));
    }),
    bus.on('local:zone', () => { for (const c of casts) c.voice?.stop(0.05); casts.length = 0; strikes.length = 0; barked.clear(); cried.clear(); riser?.voice.stop(0.05); riser = null; }),
  ];

  return {
    update() { castVoices(); approach(); if (riser?.voice.done) riser = null; },
    dispose() { for (const off of offs) off(); for (const c of casts) c.voice?.stop(0.02); riser?.voice.stop(0.02); },
  };
}
