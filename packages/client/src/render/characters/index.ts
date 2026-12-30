import { ENEMIES, THINGS, type ThingId } from '@frontier/shared';
import type { CharacterDesc, CreateCharacter } from '../../contracts.ts';
import { frontOver } from '../env/kit/fronts/index.ts';
import { DOOR } from './bodies/fixtures.ts';
import { isSmoky, smoking } from '../frontline/smoulder.ts';
import { harnessed, TEAM } from '../frontline/team.ts';
import { wornOf } from '../frontline/wear/index.ts';
import type { Ranks } from './ranks.ts';
import { castAhead, castComing, castFor, castSoon } from '../models/cast/index.ts';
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
/** An enemy may borrow a body and wear it in another colour: EnemyDef `body`, `scale` and `tint`. The scale arrives in `desc`. */
export const createCharacter = ((desc: CharacterDesc, ranks: Ranks | null = null): FrontierCharacter => {
  const look = lookOf(desc);
  const worn = wornOf(desc);
  // Whoever is only part of something larger is drawn with that.
  if (desc.def.startsWith(TEAM) || desc.def.startsWith(DOOR)) ranks = null;
  // Somebody has made one by hand, and it is here (npm run art): then that. Numbers, reach and speed stay what the server says.
  const made = castFor(look?.body ?? desc.def, desc, desc.tint ?? look?.tint);
  const view = made ? createCharacterView(made, desc, undefined, ranks) : worn ? createCharacterView(worn, desc, undefined, ranks) : createCharacterView(definitionFor(look?.body ?? desc.def, desc.kind), desc, desc.tint ?? look?.tint, ranks);
  // It is not here yet: whoever puts him into the world asks for it (game/Actors.ts).
  const soon = made ? null : castSoon(look?.body ?? desc.def, desc, desc.tint ?? look?.tint); if (soon) view.awaits = soon;
  // A whole building goes with it.
  if (desc.def.startsWith(DOOR)) { const front = frontOver(desc.def.slice(DOOR.length)), there = view.setThere; view.object.add(front); view.setThere = (share) => { there.call(view, share); front.visible = share > 0.02; }; }
  if (desc.def.startsWith(TEAM)) return harnessed(view, desc, createCharacter);
  if (isSmoky(desc.def)) return smoking(view, desc.def);
  return view;
}) satisfies CreateCharacter;
