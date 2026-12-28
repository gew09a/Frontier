import type { CharacterDesc } from '../../contracts.ts';
import type { FrontierCharacter } from '../characters/view.ts';

/** Two oxen under the yoke of a wagon: one thing for the server, so they never lose each other; each walks on its own legs. */
export const TEAM = 'front_team_';
const PLACES = [{ look: 'front_ox', x: -0.72 }, { look: 'front_ox_dark', x: 0.72 }] as const, AHEAD = 3.35;
export function harnessed(view: FrontierCharacter, desc: CharacterDesc, make: (d: CharacterDesc) => FrontierCharacter): FrontierCharacter {
  const oxen = PLACES.map(({ look, x }, i) => { const o = make({ ...desc, def: look, seed: desc.seed + i * 977 }); o.object.position.set(x * desc.scale, 0, AHEAD * desc.scale); view.object.add(o.object); return o; });
  const { update, setThere, dispose } = view;
  view.update = (dt, m) => { update.call(view, dt, m); for (const o of oxen) o.update(dt, m); };
  view.setThere = (share) => { setThere.call(view, share); for (const o of oxen) o.setThere(share); };
  view.dispose = () => { for (const o of oxen) { o.object.removeFromParent(); o.dispose(); } dispose.call(view); };
  return view;
}
