import { homeOfPerson, isThere, frontNow } from '@frontier/shared/frontline';
import { AT_HOME, PEOPLE, PERSON_IDS, zoneOfPerson, type PlaceId, type ZoneId, type ClassId, type PersonDef, type PersonId } from '@frontier/shared';
import { signOfShop } from './goodArt.ts';
import { markOver, type TaleLog } from './tales.ts';

/** What somebody is there for, as a sign: their wares, their school, their coach. '' for those who only live there. */
export function signOfPerson(p: PersonDef, mine: ClassId | null): string {
  if (p.vendor) return signOfShop(p.vendor, (id) => !id.includes(':'));
  if (p.bank) return 'bank';
  if (p.trainer) return p.trainer === 'all' || p.trainer === mine || mine === null ? 'train' : '';
  if (p.inn) return 'rest';
  return p.coach || p.stable ? 'travel' : '';
}

export interface PersonMark { readonly id: PersonId; readonly mark: 'ready' | 'offer' | 'active' | ''; readonly sign: string }
export interface MapView { readonly seen: ReadonlySet<PlaceId>; readonly met: ReadonlySet<PersonId>; readonly tales: TaleLog; readonly level: number; readonly classId: ClassId }
/** Everybody I know of: whoever lives where I have been, or has spoken to me. With what they have for me. */
export function peopleOnMap(v: MapView, zone: ZoneId = 'briarvale'): PersonMark[] {
  return PERSON_IDS.filter((id) => zoneOfPerson(id) === zone && (AT_HOME ? v.seen.has(PEOPLE[id].area) || v.met.has(id) : isThere(id, frontNow()))).map((id) => ({ id, mark: markOver(id, v.tales, v.level, v.classId), sign: signOfPerson(PEOPLE[id], v.classId) }));
}
/** Who buys and sells in a place of the second world, as it stands now. */
export const tradersAt = (node: string): PersonDef[] => PERSON_IDS.map((id) => PEOPLE[id]).filter((p) => p.vendor && homeOfPerson(p.id) === node && isThere(p.id, frontNow()));
/** The ones worth a mark on the sheet: with something for me, or something to offer. */
export const worthAMark = (p: PersonMark): boolean => p.mark === 'ready' || p.mark === 'offer' || p.sign !== '';
export const markClass = (p: PersonMark): readonly ['mk' | 'sv', string] => (p.mark === 'ready' || p.mark === 'offer' ? ['mk', p.mark] : ['sv', p.sign]);
