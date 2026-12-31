import { ITEM_BASES, hashString, mulberry32, rollItem, usableBy, type ArmorClass, type ClassId, type DevCommand, type GearRole, type ItemInstance } from '@frontier/shared';
import { FRONT_MATERIALS, powerOf, rarityAt, sameLand } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../../../dom.ts';
import { goodIcon, itemIcon } from '../../../icons/index.ts';
import type { Ui } from '../../../ui.ts';
import { button, choice, group, number, sure, type Choice } from '../kit.ts';

/** Item level 12 to 19, as everybody here reads it: power 100 to 170, eight tiers of ten. */
const STRENGTHS = [12, 13, 14, 15, 16, 17, 18, 19] as const;
export const POWERS: Choice = STRENGTHS.map((s, i) => [String(s), `${powerOf(s)}, tier ${i + 1}`] as const);
const ROLES: Choice = [['damage', 'Damage'], ['tank', 'Tank'], ['heal', 'Healing']];
const SLOTS: readonly (readonly [name: string, slots: readonly string[]])[] = [['Weapons', ['mainhand', 'twohand', 'offhand']], ['Armour', ['head', 'shoulders', 'chest', 'wrists', 'hands', 'waist', 'legs', 'feet']], ['Jewellery and cloak', ['back', 'neck', 'finger', 'trinket']]];
/** What somebody of this class can use, a weapon before a hat before a ring. */
export const wearable = (cls: ClassId): { title: string; ids: string[] }[] => SLOTS.map(([title, slots]) => ({ title, ids: slots.flatMap((s) => Object.values(ITEM_BASES).filter((b) => b.slot === s && usableBy(b, cls)).map((b) => b.id)) }));
/** For the picture alone: the server rolls its own. */
const sample = (base: string, strength: number): ItemInstance => rollItem(base, strength, rarityAt(strength), mulberry32(hashString(base)), 'dev');

/** A square with a picture, as in the bag. */
function cell(into: HTMLElement, icon: string, name: string, fn: () => void): HTMLElement {
  const b = h('button', 'dcell', into, { type: 'button', title: name, 'aria-label': name }), art = div(`dcell__art ${icon}`, b);
  keepFocusOut(b);
  b.addEventListener('click', fn);
  return art;
}

/** Everything one can have on or with one in the second world. There is no level: what counts is the power of the gear. */
export function frontKitPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd);
  let built: ClassId | null = null;
  const build = (cls: ClassId): void => {
    page.replaceChildren();
    const a = group(page, 'Gear'), power = choice(a, 'Power', POWERS, '15'), role = choice(a, 'Made for', ROLES), armor = choice(a, 'Armour', [['', 'As my class wears it'], ...(cls === 'warrior' ? [['mail', 'Mail'], ['leather', 'Leather'], ['cloth', 'Cloth']] as const : cls === 'ranger' ? [['leather', 'Leather'], ['cloth', 'Cloth']] as const : [['cloth', 'Cloth']] as const)]);
    button(a, 'Put on a whole outfit', () => { const s = Number(power.value); send({ k: 'giveSet', ilvl: s, rarity: rarityAt(s), role: role.value as GearRole, ...(armor.value ? { armor: armor.value as ArmorClass } : {}) }); });

    const b = group(page, 'One piece of that power, into my bag'), arts: { base: string; art: HTMLElement }[] = [];
    for (const { title, ids } of wearable(cls)) {
      const row = div('dcells', b); div('dcells__t', row, title);
      for (const base of ids) arts.push({ base, art: cell(row, '', ITEM_BASES[base]!.name, () => { const s = Number(power.value); send({ k: 'giveItem', base, ilvl: s, rarity: rarityAt(s) }); }) });
    }
    const show = (): void => { for (const x of arts) x.art.className = `dcell__art ${itemIcon(sample(x.base, Number(power.value)))}`; };
    power.el.addEventListener('change', show); show();

    const c = group(page, 'Materials, into my bag'), n = number(c, 'How many', 1, 99, 20), row = div('dcells', c);
    for (const m of sameLand(FRONT_MATERIALS[0])) cell(row, goodIcon(m.id), m.name, () => send({ k: 'giveGood', id: m.id, n: n.value }));
    button(c, '60 of every material', () => send({ k: 'craft', stores: 60 }), true);
    button(c, 'All rare materials and marks', () => send({ k: 'front', do: 'marks', n: 3 }), true);

    const d = group(page, 'And'), worn = number(d, 'Durability left, in percent', 0, 100, 20);
    button(d, 'Wear my gear down to that', () => send({ k: 'front', do: 'wear', n: worn.value }), true);
    button(d, 'Healing draughts', () => send({ k: 'giveGood', id: 'potion', n: 10 }), true);
    button(d, 'Food', () => send({ k: 'giveGood', id: 'stew', n: 10 }), true);
    button(d, 'Ten gold', () => send({ k: 'coins', amount: 100_000 }), true);
    button(d, 'A brute\'s maul before me', () => send({ k: 'front', do: 'arms' }), true);
    button(d, 'Master of my weapon', () => send({ k: 'front', do: 'mastery', n: 100 }), true);
    sure(d, 'Back to the camp\'s kit', 'All I wear is gone?', () => send({ k: 'front', do: 'kit' }));
  };
  return { draw() { const cls = state.classId ?? 'warrior'; if (built !== cls) build(built = cls); } };
}
