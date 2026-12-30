import type { Motion } from './motion.ts';

/** What somebody has in his hands decides how he stands, strikes and casts; nothing else about him does. */
export type Grip = 'fists' | 'one' | 'shield' | 'off' | 'two' | 'pole' | 'staff' | 'wand' | 'bow';
const LONG: ReadonlySet<string> = new Set(['polearm', 'greataxe', 'greathammer', 'maul']);
/** For the left hand, and nobody strikes with it: it is held up before one, or a lantern would hang at the knee and a book be read by the grass. */
const SHOWN: ReadonlySet<string> = new Set(['book', 'tome', 'orb', 'idol', 'torch', 'lantern', 'horn']);
/** `weapons`: kinds of what is in his hands, not of what hangs on his back. */
export function gripOf(weapons: readonly string[]): Grip {
  if (weapons.includes('bow')) return 'bow';
  // Whatever is heavy at its far end stands beside one, and is not dragged along the ground.
  if (weapons.some((w) => LONG.has(w))) return 'pole';
  if (weapons.includes('greatsword')) return 'two';
  if (weapons.includes('staff')) return 'staff';
  if (weapons.includes('shield')) return 'shield';
  if (weapons.some((w) => SHOWN.has(w))) return 'off';
  return weapons.includes('wand') ? 'wand' : weapons.length ? 'one' : 'fists';
}

/** What people do with their hands. Whatever is missing here is shown the way our own people do it (borrowed.ts). */
export interface Hands {
  readonly grip: Grip;
  /** Stands like that in a fight, and runs like that. */
  readonly ready: Motion | null; readonly run: Motion | null;
  /** By what the game calls it. */
  readonly acts: ReadonlyMap<string, readonly Motion[]>;
  /** While something builds up: raised once, and then held. */
  readonly casts: ReadonlyMap<string, { readonly start: Motion; readonly hold: Motion }>;
  /** Whatever the legs do, the arms carry it so, as this clip begins: a staff upright beside one, a long blade in both hands. At ease, and in a fight. */
  readonly ease: Carry | null; readonly alert: Carry | null;
}
export interface Carry { readonly as: Motion; readonly right: boolean; readonly left: boolean }
const SWINGS = ['attack', 'attack2', 'cut', 'swing', 'slam'], CASTS = ['shoot', 'throw', 'nova', 'bless', 'shout', 'channel'];

/** One after the other, as one. Its blow is that of the second; whoever has raised it already begins with that one. */
function after(a: Motion, b: Motion): Motion {
  return { secs: a.secs + b.secs, loop: false, speed: 0, blow: a.secs + b.blow, top: a.secs, moved: [...new Set([...a.moved, ...b.moved])], swelled: [...new Set([...a.swelled, ...b.swelled])], at(sec, out) { if (sec < a.secs) a.at(sec, out); else b.at(sec - a.secs, out); } };
}
export function handsOf(all: ReadonlyMap<string, Motion>, grip: Grip): Hands {
  const get = (n: string): Motion | null => all.get(n) ?? null, some = (...n: string[]): Motion[] => n.flatMap((x) => all.get(x) ?? []), acts = new Map<string, readonly Motion[]>(), casts = new Map<string, { start: Motion; hold: Motion }>();
  const does = (names: readonly string[], m: readonly Motion[]): void => { if (m.length) for (const a of names) acts.set(a, m); };
  const one = some('one_hand.swing_1', 'one_hand.swing_2', 'one_hand.swing_3'), two = some('two_hand.swing_1', 'two_hand.swing_2', 'two_hand.swing_3');
  does(SWINGS, grip === 'two' || grip === 'pole' || grip === 'staff' ? (two.length ? two : one) : one);
  if (grip === 'two' || grip === 'pole') does(['slam'], two.slice(2)); else does(['slam'], one.slice(2));
  if (grip === 'shield') does(['bash'], some('one_hand.bash'));
  const [draw, drawn, loose] = some('bow.draw', 'bow.hold', 'bow.release'), [raise, held, cast] = some('staff.cast_start', 'staff.cast_loop', 'staff.cast_end');
  if (grip === 'bow' && draw && drawn && loose) { does(['attack', 'attack2', 'shoot', 'throw'], [after(draw, loose)]); for (const k of ['shoot', 'channel', 'throw']) casts.set(k, { start: draw, hold: drawn }); }
  if ((grip === 'staff' || grip === 'wand' || grip === 'off') && raise && held && cast) { does(CASTS, [after(raise, cast)]); for (const k of CASTS) casts.set(k, { start: raise, hold: held }); }
  const upright: Carry | null = (grip === 'staff' || grip === 'pole') && raise ? { as: raise, right: true, left: false } : null, long: Carry | null = (grip === 'two' || grip === 'pole') && two[0] ? { as: two[0], right: true, left: true } : null;
  const up = get('one_hand.shield_idle'), shield: Carry | null = (grip === 'shield' || grip === 'off') && up ? { as: up, right: false, left: true } : null;
  return { grip, acts, casts, ease: upright ?? (grip === 'off' ? shield : null), alert: long ?? upright ?? shield, ready: (grip === 'shield' || grip === 'off' ? get('one_hand.shield_idle') : null) ?? get('idle_combat'), run: grip === 'shield' || grip === 'off' ? get('one_hand.shield_run') : null };
}
