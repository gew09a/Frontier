import {
  BRIARVALE, CONTINENT, PEOPLE, TALES, collisionForZone, compare, PLACES, goalOpen, insideShape, isMeant, regionAt, trainerOf, valeRoadDistance, wearProblem,
  type ClassId, type EnemyId, type GameEvent, type TaleDef, type WireTale,
} from '../../packages/shared/src/index.ts';
import { NOWHERE, buildNav, cellAt, navField, wayPoint, type NavField, type NavGrid } from '../../packages/shared/src/dungeons/nav.ts';
import { nearestGoal, wantedBy } from '../../packages/client/src/ui/logic/tales.ts';
import type { DebugEntity, GameDebug } from '../../packages/client/src/debug/types.ts';

/**
 * Somebody who plays Briarvale for the first time, in the real client: loaded into the page, he goes where the golden
 * arrow of the tracker goes, and does what the line under it says. He knows no quest and no shortcut. Windows are not his
 * business: while one is open he stands still, and newcomer.mjs reads it, takes its picture and presses the keys.
 */
export interface Newcomer {
  /** What he is doing, and what he believes he should do now. */
  note: string; task: string;
  /** Asks for a picture, and stands still until it has been taken. */
  ask: string | null;
  /** Play time in ms: what the pictures cost is not in it. */
  played: number;
  held: boolean; deaths: number; stuck: string[]; fights: number;
  /** Set by the driver: go here instead of after the arrow. */
  wish: { x: number; z: number; r: number } | null;
  /** Where he needed a hand, so that it went on: that is a find as well. */
  helped: string[];
  /** He is talking to the carter because his way goes on in the other world: the driver presses that line. */
  coach: boolean;
}
declare global { interface Window { __NEW__?: Newcomer } }

const press = (code: string, ms = 90): void => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), ms); };
const text = (sel: string): string => { const e = document.querySelector<HTMLElement>(sel); return e && e.offsetParent !== null ? (e.innerText ?? '').replace(/\s+/g, ' ').trim() : ''; };
const WINDOW = '.win:not([hidden])';
const BLOWS: Readonly<Record<ClassId, readonly string[]>> = { warrior: ['shield_slam', 'savage_strike', 'cleave'], mage: ['arcane_blast', 'firebolt'], ranger: ['poison_arrow', 'aimed_shot', 'quick_shot'] };

export function play(every = 20_000): Newcomer {
  const d: GameDebug = window.__GAME_DEBUG__!, cls = d.player!.classId as ClassId, melee = cls === 'warrior', world = collisionForZone(BRIARVALE), grid: NavGrid = buildNav(world, () => true, 0.5, true);
  const me: Newcomer = { note: '', task: '', ask: null, played: 0, held: false, deaths: 0, stuck: [], fights: 0, wish: null, helped: [], coach: false };
  const fields = new Map<number, NavField>(), road = new Int8Array(grid.free.length);
  /** Like navField, but along the roads where there are some: that is how one walks who does not know the way. */
  const fieldTo = (x: number, z: number): NavField => {
    const goal = cellAt(grid, x, z), had = fields.get(goal);
    if (had) return had;
    const dist = new Uint16Array(grid.free.length).fill(NOWHERE), waves: number[][] = [[goal]], { cols, rows } = grid;
    if (goal >= 0) dist[goal] = 0; else waves[0] = [];
    for (let c = 0; c < waves.length; c++) for (const k of waves[c] ?? []) {
      if (dist[k] !== c) continue;
      const i = k % cols, j = (k - i) / cols;
      for (let q = 0; q < 8; q++) {
        const dx = [1, 1, 0, -1, -1, -1, 0, 1][q]!, dz = [0, 1, 1, 1, 0, -1, -1, -1][q]!, a = i + dx, b = j + dz;
        if (a < 0 || b < 0 || a >= cols || b >= rows) continue;
        const n = b * cols + a;
        if (!(grid.links[n]! & (1 << ((q + 4) % 8)))) continue;
        if (!road[n]) road[n] = valeRoadDistance(grid.minX + a + 0.5, grid.minZ + b + 0.5) < 2.2 ? 1 : 2;
        const cost = c + Math.round((dx && dz ? 14 : 10) * (road[n] === 1 ? 0.55 : 1));
        if (cost < dist[n]!) { dist[n] = cost; (waves[cost] ??= []).push(n); }
      }
    }
    const f: NavField = { grid, dist, goal, wave: [], most: Infinity };
    if (fields.size > 24) fields.clear();
    fields.set(goal, f);
    return f;
  };

  /** Out on the continent a grid of everything would be far too much: only the stretch he is on, made anew when he leaves it. */
  const STRETCH_M = 170;
  let stretch: { x: number; z: number; to: string; field: NavField } | null = null;
  const fieldOver = (x: number, z: number): NavField => {
    const p = d.player!, to = `${x.toFixed(0)},${z.toFixed(0)}`;
    if (stretch && stretch.to === to && Math.max(Math.abs(p.x - stretch.x), Math.abs(p.z - stretch.z)) < STRETCH_M * 0.6) return stretch.field;
    const land = collisionForZone(CONTINENT), g = buildNav({ ...land, bounds: { minX: Math.floor(p.x - STRETCH_M), maxX: Math.floor(p.x + STRETCH_M), minZ: Math.floor(p.z - STRETCH_M), maxZ: Math.floor(p.z + STRETCH_M) } }, () => true, 0.5, true);
    let goal = { x, z };
    if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) > STRETCH_M - 3) {
      const from = navField(g, p.x, p.z, 400); let least = Infinity;
      for (let k = 0; k < from.dist.length; k++) if (from.dist[k] !== NOWHERE) { const cx = g.minX + (k % g.cols) + 0.5, cz = g.minZ + Math.floor(k / g.cols) + 0.5, cost = from.dist[k]! / 10 + 1.5 * Math.hypot(x - cx, z - cz); if (cost < least) { least = cost; goal = { x: cx, z: cz }; } }
    }
    stretch = { x: p.x, z: p.z, to, field: navField(g, goal.x, goal.z, 400) };
    return stretch.field;
  };
  /** Three times in the way on one spot, between a boat and the boards: then along it for a moment, each time another way. */
  let held = 0, heldAt = { x: 0, z: 0 }, outUntil = 0, out = 0;
  let last = { x: 0, z: 0 }, movedAt = 0, side = 0, sideUntil = 0, at = 0, askedAt = 0, usedAt = 0, facedAt = 0, pressedAt = 0, resting = false, dead = false, busyUntil = 0, healedAt = -1e9, goalAt = 0, goalWas = '', foe = -1, foeAt = 0, talkedTo = -1, talkedAt = -1e9, looted = -1e9, level = d.player!.level, area: string | null = null, hits = 0;
  const places = new Set<string>(), teles = new Map<number, Extract<GameEvent, { e: 'tele' }>>(); let heard = d.events.at(-1)?.at ?? 0;
  const shy = new Map<number, number>();
  const stand = (): void => { d.setMove(0, 0); movedAt = at; };
  /** One step nearer. True: there. What moves is followed straight on out there, and not with a new grid at every step. */
  const toward = (x: number, z: number, near: number, moves = false): boolean => {
    const p = d.player!, left = Math.hypot(x - p.x, z - p.z);
    if (left <= near) { stand(); return true; }
    if (Math.hypot(p.x - last.x, p.z - last.z) > 0.9) { last = { x: p.x, z: p.z }; movedAt = at; }
    if (at - movedAt > 1400) { me.stuck.push(`${p.x.toFixed(1)},${p.z.toFixed(1)} towards ${x.toFixed(0)},${z.toFixed(0)}`); press('Space'); side = side === 1.4 ? -1.4 : 1.4; sideUntil = at + 700; movedAt = at; held = Math.hypot(p.x - heldAt.x, p.z - heldAt.z) < 3 ? held + 1 : 1; heldAt = { x: p.x, z: p.z }; if (held >= 3) { held = 0; outUntil = at + 2600; out += 2.2; } }
    if (at < outUntil) { d.setMove(Math.sin(out), Math.cos(out)); d.look(out); return false; }
    const f = left < 3 ? null : d.zone === 'briarvale' ? fieldTo(x, z) : moves ? null : fieldOver(x, z), w = (f && wayPoint(f, p.x, p.z, 9)) ?? { x, z }, dx = w.x - p.x, dz = w.z - p.z, l = Math.hypot(dx, dz) || 1, s = at < sideUntil ? side : 0;
    d.setMove((dx + dz * s) / l, (dz - dx * s) / l);
    d.look(Math.atan2(dx, dz));
    return false;
  };
  const picture = (what: string): void => { if (!me.ask) { me.ask = what; askedAt = me.played; stand(); } };

  /** Out of the red. */
  const dodge = (): boolean => {
    for (const { at: t, ev } of d.events) { if (t <= heard) continue; heard = t; if (ev.e === 'tele') teles.set(ev.id, ev); else if (ev.e === 'teleStop') teles.delete(ev.id); }
    const now = d.serverNow, p = d.player!, on = [...teles.values()].filter((t) => { if (t.end < now) { teles.delete(t.id); return false; } return now > t.start + 350; }), bad = (x: number, z: number): boolean => on.some((t) => insideShape(t.shape, t.x, t.z, t.yaw, x, z, 0.8));
    if (!bad(p.x, p.z)) return false;
    for (let r = 1; r < 11; r++) for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (!bad(x, z) && cellAt(grid, x, z) >= 0) { d.setMove(Math.sin(a), Math.cos(a)); movedAt = at; return true; } }
    return false;
  };

  const strike = (e: DebugEntity): void => {
    const p = d.player!;
    if (at - pressedAt < 160) return;
    pressedAt = at;
    if (d.target?.id !== e.id) d.setTarget(e.id);
    if (!p.auto) press('KeyT');
    if (d.queued || d.gcdRemaining > 250 || d.cast) return;
    const known = d.vale.known, off = (a: string): boolean => (known[a] ?? 0) > 0 && (d.cooldowns[a] ?? 0) < 250;
    if (melee && e.cast && off('shield_bash') && e.distance < 4) { d.castAbility('shield_bash'); return; }
    if (cls === 'mage' && p.hp < p.maxHp * 0.5 && off('arcane_mend')) { d.castAbility('arcane_mend'); return; }
    if (cls === 'mage' && e.distance < 5 && off('frost_nova')) { d.castAbility('frost_nova'); return; }
    const a = BLOWS[cls].find(off);
    if (a) d.castAbility(a);
  };
  /** Up to somebody or something, and F. True: pressed. */
  const useIt = (e: DebugEntity, near: number): boolean => {
    const p = d.player!;
    if (!toward(e.x, e.z, near)) return false;
    d.look(Math.atan2(e.x - p.x, e.z - p.z));
    if (at - usedAt < 900) return false;
    if (d.interactId !== e.id) {
      // F points at somebody else: that is worth knowing. After two seconds he does it all the same.
      if (facedAt === 0) facedAt = at;
      if (at - facedAt < 2000) return false;
      me.stuck.push(`F does not point at ${e.name || e.def} from ${p.x.toFixed(1)},${p.z.toFixed(1)}`); d.interact(e.id);
    } else press('KeyF');
    usedAt = at; facedAt = 0;
    return true;
  };

  /** What the tracker follows: its name stands on the screen, and the rest a player knows from the talk. */
  const followed = (): { d: TaleDef; t: WireTale | undefined } | null => {
    const name = text('.quest.is-followed .quest__name'), log = d.vale.log.find((t) => TALES[t.id]?.name === name), def = log ? TALES[log.id] : Object.values(TALES).find((t) => t.name === name && t.region === (d.zone === 'briarvale' ? null : regionAt(d.player!.x, d.player!.z)));
    return def ? { d: def, t: log } : null;
  };
  const visit = (who: string): void => {
    const p = PEOPLE[who as keyof typeof PEOPLE], e = d.entities.find((x) => x.meta.who === who);
    me.note = `to ${p.name}`;
    if (!e) { toward(p.x + Math.sin(p.yaw) * 1.6, p.z + Math.cos(p.yaw) * 1.6, 1.5); return; }
    if (talkedTo === e.id && at - talkedAt < 6000) { stand(); return; }
    if (useIt(e, 2.4)) { talkedTo = e.id; talkedAt = at; }
  };

  const step = (): void => {
    const p = d.player;
    if (!p || !d.ready) return;
    if (document.querySelector(WINDOW)) { stand(); return; }
    if (at < busyUntil && !p.combat) { stand(); return; }
    if (p.state === 'dead') { stand(); if (!dead) { dead = true; me.deaths++; me.note = 'dead'; picture('died'); setTimeout(() => d.respawn(), 9000); setTimeout(() => { dead = false; }, 12000); } return; }
    if (p.level !== level) { level = p.level; picture(`level-${level}`); return; }
    if (d.vale.area !== area) { area = d.vale.area; if (area && !places.has(area)) { places.add(area); picture(`area-${area}`); return; } }
    if (me.played - askedAt > every) { picture('on-the-way'); return; }

    const mine = followed(), want = mine?.t ? wantedBy(mine.t, mine.d) : { foes: new Set<string>(), things: new Set<string>() };
    me.task = `${text('.quest.is-followed .quest__name')} | ${text('.quest.is-followed .quest__what')} ${text('.quest.is-followed .quest__count')} | ${text('.quest.is-followed .quest__far')}`;
    const foes = d.entities.filter((e) => e.kind === 'enemy' && e.hostile && e.state !== 'dead' && e.hp > 0), on = foes.filter((e) => e.target === p.id && e.distance < 30).sort((a, b) => a.distance - b.distance);
    if (p.combat && p.hp < p.maxHp * 0.4 && at - looted > 31_000 && (d.inventory?.goods.potion ?? 0) > 0) { looted = at; press('Digit7'); }
    if (dodge()) { me.note = 'out of the red'; return; }
    if (p.combat && p.hp < p.maxHp * 0.18 && at - healedAt > 20_000) { healedAt = at; me.helped.push(`nearly dead, healed: ${on.map((e) => `${e.name || e.def} ${e.level}`).join(', ')}`); d.dev({ k: 'heal' }); }
    let prey = foes.find((e) => e.id === foe && e.distance < 45);
    if (on.length > 0 && (!prey || prey.distance > on[0]!.distance + 4)) prey = on[0];
    if (!prey && !resting) {
      prey = foes.filter((e) => want.foes.has(e.def) && isMeant(mine!.d, e.def as EnemyId, e.level) && e.distance < 34 && !(shy.get(e.id)! > at)).sort((a, b) => a.distance - b.distance)[0];
    }
    if (prey) {
      if (prey.id !== foe) { foe = prey.id; foeAt = at; hits = prey.hp; me.fights++; }
      if (at - foeAt > 25_000 && prey.hp >= hits) { shy.set(prey.id, at + 60_000); foe = -1; return; }
      me.note = `fighting ${prey.name || prey.def} ${prey.hp}/${prey.maxHp}, my life ${Math.round((100 * p.hp) / p.maxHp)}%`;
      const reach = melee ? 2.5 : 19;
      if (prey.distance > reach && !d.cast) toward(prey.x, prey.z, reach - 0.4, true); else { stand(); d.look(Math.atan2(prey.x - p.x, prey.z - p.z)); }
      if (prey.distance < reach + 3) strike(prey);
      if (prey.hp < prey.maxHp * 0.6 && prey.hp > 0 && me.fights % 3 === 1 && me.played - askedAt > 8000) picture(`fight-${prey.def}`);
      return;
    }
    foe = -1;
    const body = d.entities.filter((e) => e.lootable && e.distance < 14).sort((a, b) => a.distance - b.distance)[0];
    if (body && at - looted > 700) { me.note = 'looting'; if (toward(body.x, body.z, 2.2)) { looted = at; if (d.interactId === body.id) press('KeyF'); else d.loot(body.id); } return; }
    const better = d.inventory?.bag.find((i) => !wearProblem(i, cls, p.level) && compare(d.inventory!.gear, i, cls).verdict === 'better');
    if (better) { d.equip(better.uid); me.note = `puts on ${better.name}`; return; }
    if (p.hp < p.maxHp * 0.5) { if (!resting) press('Digit8'); resting = true; } else if (p.hp > p.maxHp * 0.85) resting = false;
    if (resting) { me.note = 'resting'; stand(); return; }

    if (me.wish) { me.note = `sent to ${me.wish.x.toFixed(0)},${me.wish.z.toFixed(0)}`; if (toward(me.wish.x, me.wish.z, me.wish.r)) { me.wish = null; picture('sent'); } return; }
    // The board asks for it. The warrior does as he is told, the others walk on: both ends of it want to be seen.
    if (melee && /stand still|very good bees|he's quiet|lovely hum/i.test(text('.sign--event') || text('.sign'))) { me.note = 'stands still'; stand(); return; }
    // The card in the corner says that there is something to learn, and the trainer is not far.
    const trainer = PEOPLE[trainerOf(cls)];
    if (text('.guide__h') === 'Learn something' && Math.hypot(trainer.x - p.x, trainer.z - p.z) < 55) { visit(trainer.id); return; }
    me.coach = false;
    if (text('.quest.is-followed .quest__name') === 'The Coach to Hollowdown') { me.coach = true; visit('bram'); return; }
    if (!mine) { me.note = 'no arrow'; const hint = text('.guide__h'); if (hint === 'Look around') { toward(p.x + 4, p.z, 1); return; } if (d.zone === 'briarvale') visit('alda'); else stand(); return; }
    // In the other world: the server says where one gets on the coach, or who is nearest.
    const away = (who: string): boolean => (d.zone === 'continent') !== (PEOPLE[who as keyof typeof PEOPLE].area in PLACES && PLACES[PEOPLE[who as keyof typeof PEOPLE].area].zone === 'continent');
    const { d: def, t } = mine, now = `${def.id} ${t?.status} ${t?.parts} ${text('.quest.is-followed .quest__what')}`;
    if (now !== goalWas) { goalWas = now; goalAt = at; }
    // Two minutes and a half without getting anywhere: somebody gives him a hand, and that is written down.
    if (t && t.status === 'active' && at - goalAt > 150_000) { goalAt = at; me.helped.push(`no further with ${def.name} (${t.parts}), done for him`); d.dev({ k: 'tale', id: def.id, state: 'ready' }); return; }
    const g = t ? nearestGoal(t.goals, p.x, p.z) : null;
    if (!t) { visit(def.giver); return; }
    if (t.status === 'ready' || def.goals.every((q) => q.t === 'talk' && !q.who)) {
      const who = typeof def.ender === 'string' ? def.ender : def.ender[cls];
      if (away(who)) { if (d.zone === 'briarvale') { me.coach = true; visit('bram'); } else if (g) toward(g.x, g.z, 2); return; }
      visit(who); return;
    }
    const thing = d.entities.filter((e) => e.kind === 'object' && want.things.has(e.def) && e.meta.use === 'work' && !(shy.get(e.id)! > at)).sort((a, b) => a.distance - b.distance)[0];
    if (thing && thing.distance < 60) { me.note = `at work on ${thing.name || thing.def}`; if (useIt(thing, 1.9)) { busyUntil = at + 3600; shy.set(thing.id, (shy.get(thing.id) ?? 0) < 0 ? at + 30_000 : -1); } return; }
    // One of the things people have lost or left standing: it is pressed like everything else.
    const lost = d.entities.filter((e) => typeof e.meta.find === 'string' && e.distance < 40 && def.goals.some((q, i) => q.t === 'find' && q.id === e.meta.find && goalOpen(def, t.parts, i)) && !(shy.get(e.id)! > at)).sort((a, b) => a.distance - b.distance)[0];
    if (lost) { me.note = `to ${lost.name || lost.def}`; if (useIt(lost, 2)) { busyUntil = at + 3600; shy.set(lost.id, at + 12_000); } return; }
    const tool = def.goals.some((q, i) => q.t === 'useOn' && goalOpen(def, t.parts, i));
    if (tool) { const at2 = d.entities.filter((e) => want.foes.has(e.def as EnemyId) && e.distance < 5).sort((a, b) => a.distance - b.distance)[0]; if (at2 && d.interactId === at2.id && at - usedAt > 1200) { usedAt = at; busyUntil = at + 2500; press('KeyF'); return; } }
    const talk = def.goals.find((q, i) => q.t === 'talk' && q.who && goalOpen(def, t.parts, i));
    if (talk?.t === 'talk' && talk.who) { visit(talk.who); return; }
    // Somebody waits until one says the word, and the line says so.
    const walk = def.goals.find((q, i) => q.t === 'escort' && goalOpen(def, t.parts, i));
    if (walk?.t === 'escort' && / when you are ready/.test(text('.quest.is-followed .quest__what'))) { visit(walk.who); return; }
    if (g) { me.note = `to ${def.name}`; if (toward(g.x, g.z, Math.max(2, Math.min(g.r * 0.5, 14)))) { me.note = 'there, and nothing to be seen'; toward(g.x + Math.sin(at / 5000) * Math.min(g.r, 24), g.z + Math.cos(at / 5000) * Math.min(g.r, 24), 1); } return; }
    stand();
  };

  // The clock is that of one's own movement: when the machine paints for a second, nobody has walked for a second.
  let was = d.net.commands;
  const loop = (): void => {
    const now = d.net.commands, dt = Math.max(0, now - was) * (1000 / 60); was = now;
    if (me.held || me.ask) { d.setMove(0, 0); return; }
    me.played += dt; at += dt;
    try { step(); } catch (err) { me.note = `BROKE ${String((err as Error).stack).slice(0, 300)}`; }
  };
  setInterval(loop, 60);
  window.__NEW__ = me;
  return me;
}
