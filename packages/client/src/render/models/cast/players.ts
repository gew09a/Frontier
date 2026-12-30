import type { ClassId } from '@frontier/shared';
import type { CharacterDesc } from '../../../contracts.ts';
import { personOf } from '../../characters/outfits/body/person.ts';
import { describeLook } from '../../characters/outfits/contract.ts';
import { CLASSIC } from '../../characters/outfits/dress.ts';
import { paletteOf } from '../../characters/outfits/palettes.ts';
import type { Picked } from '../dress.ts';
import { oldArm } from '../oldArms.ts';
import { art } from '../store.ts';
import { person, type Body, type Clothes, type Person, type Slot } from './person.ts';
import type { Role } from './role.ts';

const SLOTS: readonly Slot[] = ['chest', 'shoulders', 'wrists', 'waist', 'legs', 'feet', 'hands', 'head', 'back'];
/** Which set a style of ours is played by, for as long as there are only four of them; of everything else its kind decides. */
const BY_STYLE: Readonly<Record<string, string>> = { classic_mail: 'town_guard', classic_cloth: 'ashen_cloth', classic_leather: 'ranger_leather', recruit: 'town_guard', footman: 'town_guard', wardmail: 'town_guard', banneret: 'town_guard' };
const BY_KIND: Readonly<Record<string, string>> = { cloth: 'ashen_cloth', leather: 'ranger_leather', mail: 'scale_mail' };
/** And of a weapon. Whatever is not here is held the way ours made it (oldArms.ts). */
const ARMS: Readonly<Record<string, string>> = { sword: 'worn_sword', offblade: 'worn_sword@grip_l', greatsword: 'iron_greatsword', staff: 'worn_staff', bow: 'ranger_bow', shield: 'worn_shield' };
/** An item's four colours in the words of a delivery. */
const dyeOf = (palette: string): Picked => { const p = paletteOf(palette); return { cloth: p.main, 'second color: trim': p.trim, leather: p.hide, metal: p.metal }; };

/** Players, too? Until every one of their garments has somebody who has made it, one may want them as ever: `&players=old`, `&players=new`. */
export const PLAYERS = ((): boolean => { const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('players'); return asked ? asked === 'new' : true; })();
/** Whoever plays: his face and hair come from his name, as ever, and everything else from what he has on. `tool`: instead of what is in his hands; `pack`: a crate on his back. */
export function hero(classId: ClassId, seed: number, looks: CharacterDesc['gear'], tool: string | null = null, pack = false): Role {
  const who = personOf(seed, classId), body: Body = who.jaw < 0.95 ? 'human_f' : 'human_m', worn = looks ?? CLASSIC[classId], clothes: Clothes = {}, holds: string[] = [];
  for (const s of SLOTS) {
    const look = worn[s]; if (!look) continue;
    const [, style = '', palette = ''] = look.split('/'), { style: { kind }, paletteId } = describeLook(look), set = BY_STYLE[style] ?? BY_KIND[kind]; if (!set) continue;
    // Gloves and a hat there are only of one kind so far.
    clothes[s] = { set: (s === 'hands' && kind !== 'cloth') || (s === 'head' && kind === 'mail') ? 'town_guard' : set, dye: dyeOf(style.startsWith('classic') ? palette : paletteId) };
  }
  // The one cape there is comes with a hood and a pauldron: whoever has a cloak wears that, in its colours, and nobody sees what is under it.
  if (worn.back) { const { cloth, leather } = dyeOf(worn.back.split('/')[2] ?? ''), under = clothes.shoulders; clothes.shoulders = { set: 'ranger_leather', dye: { ...(typeof under === 'object' ? under.dye : {}), ...(cloth ? { cloth } : {}), ...(leather ? { leather } : {}) } }; }
  // An archer without arrows is a man with a stick.
  if (!tool && /^mainhand\/(bow|crossbow)/.test(worn.mainhand ?? '')) clothes.back = { set: 'ranger_leather', dye: dyeOf(worn.offhand?.split('/')[2] ?? 'walnut') };
  for (const s of ['mainhand', 'offhand'] as const) {
    const look = s === 'mainhand' ? tool ?? worn[s] : tool ? undefined : worn[s]; if (!look) continue;
    const [, style = ''] = look.split('/'), kind = describeLook(look).style.kind, arm = (tool && s === 'mainhand' ? undefined : ARMS[style.replace(/_.*$/, '')] ?? ARMS[kind]) ?? oldArm(look);
    // Both hands are taken, whatever the server says the other one holds.
    if (s === 'offhand' && (kind === 'quiver' || holds.some((h) => ['greatsword', 'staff', 'greataxe', 'maul', 'bow'].includes(art()?.pieces[h]?.weapon ?? '')))) continue;
    if (arm) holds.push(arm);
  }
  const crate = pack ? oldArm('pack') : null; if (crate) holds.push(crate);
  return person({ body, hair: body === 'human_m' && who.cut === 'bald' ? null : undefined, beard: body === 'human_m' && ['full', 'long', 'goatee'].includes(who.beard) ? 'beard_full' : null, clothes, holds, colours: { skin: who.skin, hair: who.hair, iris: who.eyes } } as Person, { rim: '#ffe6cf', rimStrength: 0.4 });
}

