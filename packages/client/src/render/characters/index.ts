import { ENEMIES, THINGS, type ThingId } from '@frontier/shared';
import type { CharacterDesc, CreateCharacter } from '../../contracts.ts';
import { frontOver } from '../env/kit/fronts/index.ts';
import { DOOR } from './bodies/fixtures.ts';
import { isSmoky, smoking } from '../frontline/smoulder.ts';
import { harnessed, TEAM } from '../frontline/team.ts';
import { wornOf } from '../frontline/wear/index.ts';
import type { Ranks } from './ranks.ts';
import { castAhead, castComing, castFlows, castFor, castSoon } from '../models/cast/index.ts';
import { diary } from '../models/diary.ts';
import { definitionFor } from './registry.ts';
import { createCharacterView, type FrontierCharacter } from './view.ts';

export type { FrontierCharacter } from './view.ts';
export { hurryTailors } from './outfits/dress.ts';
export { KNOWN_CHARACTERS } from './registry.ts';

type Look = { body?: string; tint?: readonly [hex: string, k: number] };
/** What a quest sends people to has a name of its own in every region, and looks like something there is a body for. */
const lookOf = (desc: CharacterDesc): Look | undefined => (Object.hasOwn(ENEMIES, desc.def) ? (ENEMIES as Readonly<Record<string, Look>>)[desc.def] : desc.kind === 'object' ? { body: THINGS[desc.def as ThingId]?.look } : undefined);
const who = (desc: CharacterDesc): { body: string; desc: CharacterDesc; tint?: CharacterDesc['tint'] } => { const look = lookOf(desc), tint = desc.tint ?? look?.tint; return { body: look?.body ?? desc.def, desc, ...(tint ? { tint } : {}) }; };
/** These will be met: models of theirs that somebody has made by hand are fetched, if there are any. */
export const expectAll = (all: readonly CharacterDesc[]): void => { castAhead(all.map(who)); };
/** Is there one, and is it not here yet? */
export const isExpected = (desc: CharacterDesc): boolean => { const w = who(desc); return castComing(w.body, desc, w.tint); };
/**
 * Whoever has a model that is not here yet had a body of ours made for him in the meantime: forty milliseconds of standstill for each kind, only to be taken off again a moment later. So
 * whoever may wait (`wait`) is nobody until then. That goes on for so long, ms, and four times
 * as long while others keep coming, for then it is his turn soon; after that he gets ours after all, and somebody who may strike gets it sooner.
 */
const PATIENCE_MS = 2000, FOE_MS = 1000, MORE = 4, tired = new Map<string, number>();
const whose = (desc: CharacterDesc): string => `${desc.def}/${desc.name ?? desc.seed}`;
function nobodyYet(desc: CharacterDesc, body: string, soon: (far: number) => boolean): FrontierCharacter | null {
  const key = whose(desc), from = performance.now(), gaveUp = tired.get(key); if (gaveUp !== undefined) { tired.delete(key); if (from - gaveUp < 5000) return null; }
  const { height, size, radius, reach } = definitionFor(body, desc.kind), view = createCharacterView({ ...definitionFor('warrior', 'player'), height, ...(size ? { size } : {}), ...(radius ? { radius } : {}), ...(reach ? { reach } : {}) }, desc, undefined, null, true), most = desc.kind === 'enemy' ? FOE_MS : PATIENCE_MS;
  view.awaits = (far) => { if (soon(far)) return true; const now = performance.now(); if (now - from < (castFlows() ? most * MORE : most)) return false; if (tired.size > 200) tired.clear(); tired.set(key, now); return true; };
  return view;
}
/** An enemy may borrow a body and wear it in another colour: EnemyDef `body`, `scale` and `tint`. The scale arrives in `desc`. */
export const createCharacter = ((desc: CharacterDesc, ranks: Ranks | null = null): FrontierCharacter => {
  const look = lookOf(desc);
  const worn = wornOf(desc);
  // Whoever is only part of something larger is drawn with that.
  if (desc.def.startsWith(TEAM) || desc.def.startsWith(DOOR)) ranks = null;
  // Somebody has made one by hand, and it is here (npm run art): then that. Numbers, reach and speed stay what the server says.
  const made = castFor(look?.body ?? desc.def, desc, desc.tint ?? look?.tint);
  // It is not here yet: whoever puts him into the world asks for it (game/Actors.ts).
  const soon = made ? null : castSoon(look?.body ?? desc.def, desc, desc.tint ?? look?.tint), waits = soon && desc.wait ? nobodyYet(desc, look?.body ?? desc.def, soon) : null; if (waits) return waits;
  const began = performance.now(), view = made ? createCharacterView(made, desc, undefined, ranks) : worn ? createCharacterView(worn, desc, undefined, ranks) : createCharacterView(definitionFor(look?.body ?? desc.def, desc.kind), desc, desc.tint ?? look?.tint, ranks);
  if (soon) view.awaits = soon;
  diary.took(`${made ? 'new' : 'old'} body of ${desc.def}`, performance.now() - began);
  // A whole building goes with it.
  if (desc.def.startsWith(DOOR)) { const front = frontOver(desc.def.slice(DOOR.length)), there = view.setThere; view.object.add(front); view.setThere = (share) => { there.call(view, share); front.visible = share > 0.02; }; }
  if (desc.def.startsWith(TEAM)) return harnessed(view, desc, createCharacter);
  if (isSmoky(desc.def)) return smoking(view, desc.def);
  return view;
}) satisfies CreateCharacter;
