import { CLASSES, ZONES, type DevPerson, type ZoneId } from '@frontier/shared';
import type { ClientState } from '../../contracts.ts';
import { div, flagOf, placeOf, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { spotOfMate, spreadMates, type MateSpot } from './mates.ts';

/** Everybody who is playing, on every map: only for the one who runs the game, who alone is told where they are (game/State.ts, `desk`). */

/** Those who have no mark of their own already, as members of my party. */
export const strangers = (state: ClientState): readonly DevPerson[] => (state.desk?.self.people ? state.desk.people.filter((p) => !state.party?.members.some((m) => m.id === p.id)) : []);
/** Where he belongs on the map of `zone`; see spotOfMate. Whoever I can see stands where I see him. */
export function spotOfPerson(state: ClientState, p: DevPerson, zone: string): MateSpot | null {
  const spot = spotOfMate(p, zone), e = spot?.exact && state.zone === zone ? state.entities.get(p.id) : undefined;
  return e && spot ? { ...spot, x: e.x, z: e.z } : spot;
}
/** "Isolde, mage 12", and where she is when it is not where the mark stands. */
export const labelOfPerson = (p: DevPerson, exact: boolean): string => `${p.name}, ${CLASSES[p.classId].name.toLowerCase()} ${p.level}${exact ? '' : `, in ${ZONES[p.zone].name}`}${p.dead ? ', dead' : ''}`;

/** So near to my own mark, px. */
const UNDER_ME = 20;

export function createCrowd(state: ClientState, layer: HTMLElement): { update(zone: ZoneId | string, to: (x: number, z: number) => { x: number; y: number } | null): void } {
  const mark = () => {
    const el = div('mate mate--other', layer), art = div('mate__art', el), name = div('mate__name', el);
    el.hidden = true;
    let cls = '';
    return { line(n: number) { const v = n ? `${10 + n * 14}px` : ''; if (name.style.top !== v) name.style.top = v; }, at: placeOf(el), shown: shownOf(el), name: textOf(name), dead: flagOf(el, 'is-dead'), there: flagOf(el, 'is-there'), look(v: string) { if (v !== cls) { cls = v; el.dataset.class = v; art.className = `mate__art ${iconClass('cl', v)}`; } } };
  };
  const marks: ReturnType<typeof mark>[] = [];
  let used = 0;
  return {
    update(zone, to) {
      // Everybody else pays one look for it.
      if (!state.desk && used === 0) return;
      // Where my own mark is, also on the map of another land than the one I am in: at the way there.
      const { me } = state, at = me && state.zone ? spotOfMate({ id: me.id, zone: state.zone, here: true, x: me.x, z: me.z }, zone) : null, mine = at ? to(at.x, at.z) : null;
      const seen = strangers(state).flatMap((o) => { const spot = spotOfPerson(state, o, zone), p = spot ? to(spot.x, spot.z) : null; return p && spot ? [{ o, exact: spot.exact, p }] : []; }), places = spreadMates(seen.map((s) => s.p), mine);
      for (const [i, s] of seen.entries()) {
        const k = marks[i] ??= mark(), p = places[i]!;
        k.shown(true); k.look(s.o.classId); k.name(labelOfPerson(s.o, s.exact)); k.dead(s.o.dead); k.there(!s.exact); // My own arrow lies over everything: a name that begins below it can be read.
        k.line(p.line + (mine && Math.hypot(p.x - mine.x, p.y - mine.y) < UNDER_ME ? 1 : 0)); k.at(p.x, p.y);
      }
      for (let i = seen.length; i < used; i++) marks[i]!.shown(false);
      used = seen.length;
    },
  };
}
