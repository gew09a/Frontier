import { ITEM_BASES, RARITIES, SETS, TREES, UNIQUES, usableBy, type ClassId, type DevCommand, type GearRole, type Rarity } from '@frontier/shared';
import { div, h, keepFocusOut } from '../dom.ts';
import type { Ui } from '../ui.ts';

const TOP = 50, BEST_ITEM = 60, GOLD = 10_000;
const ROLES: readonly (readonly [GearRole, string])[] = [['damage', 'Damage'], ['tank', 'Tank'], ['heal', 'Healing']];
const word = (s: string): string => s[0]!.toUpperCase() + s.slice(1);

/** What somebody of this class can be given: every kind of thing, and everything with a name of its own. */
export function givable(cls: ClassId): { kinds: { id: string; name: string }[]; named: { id: string; name: string }[] } {
  const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name);
  return {
    kinds: Object.values(ITEM_BASES).filter((b) => usableBy(b, cls)).map((b) => ({ id: b.id, name: b.name })).sort(byName),
    named: Object.entries(UNIQUES).filter(([, u]) => { const b = ITEM_BASES[u.base]; return b !== undefined && usableBy(b, cls); }).map(([id, u]) => ({ id, name: u.name })).sort(byName),
  };
}

/** Level, gear, money: for the one who builds the game. Only there where the server has said that he may; it checks every single command again. */
export function createDevTools(ui: Ui): void {
  const { state, intents } = ui.g;
  let builtFor = '';
  const win = ui.windows.create({ id: 'dev', title: 'Developer', onOpen: () => build() });
  // A number typed in here is no ability.
  win.el.dataset.keys = 'own';
  win.el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); ui.windows.toggle('dev', false); } });
  const send = (cmd: DevCommand): void => intents.dev(cmd);

  const build = (): void => {
    const cls = state.classId ?? 'warrior', level = state.me?.level ?? 1;
    if (builtFor === cls) { for (const i of win.body.querySelectorAll<HTMLInputElement>('input[data-level]')) i.value = String(level); return; }
    builtFor = cls;
    win.body.replaceChildren();
    const group = (title: string): HTMLElement => { const g = div('dev', win.body); h('h3', 'set__h', g, { text: title }); return div('dev__row', g); };
    const number = (into: HTMLElement, label: string, max: number): (() => number) => {
      const l = h('label', 'dev__field', into, { text: label }), i = h('input', 'dev__num', l, { type: 'number', min: '1', max: String(max), step: '1' });
      i.dataset.level = ''; i.value = String(level);
      return () => { const n = Math.round(Number(i.value)), v = Math.max(1, Math.min(max, Number.isFinite(n) ? n : 1)); i.value = String(v); return v; };
    };
    const choice = (into: HTMLElement, label: string, all: readonly (readonly [string, string])[], first = all[0]![0]): (() => string) => {
      const l = h('label', 'dev__field', into, { text: label }), s = h('select', 'dev__pick', l);
      for (const [v, t] of all) s.append(new Option(t, v, v === first, v === first));
      return () => s.value;
    };
    const button = (into: HTMLElement, text: string, fn: () => void, plain = false): HTMLButtonElement => { const b = h('button', plain ? 'btn btn--plain' : 'btn', into, { type: 'button', text }); keepFocusOut(b); b.addEventListener('click', fn); return b; };
    const tick = (into: HTMLElement, text: string): (() => boolean) => { const l = h('label', 'set__check', into), i = h('input', '', l, { type: 'checkbox' }); div('set__box', l); div('', l, text); return () => i.checked; };

    const a = group('Level'), lv = number(a, 'Level', TOP);
    button(a, 'Set level', () => send({ k: 'level', level: lv() }));
    const b = group('Ready to play at that level'), tree = choice(b, 'Talents', TREES[cls].map((t) => [t.name, t.name] as const), TREES[cls].find((t) => t.role === 'damage')?.name);
    const travel = tick(b, 'Take me to a zone for it');
    button(b, 'Make me ready', () => send({ k: 'ready', level: lv(), tree: tree(), ...(travel() ? {} : { stay: true }) }));
    div('set__note', b, 'The level above, with its abilities, talents, a rare outfit, coins and food.');

    const c = group('Gear'), il = number(c, 'Item level', BEST_ITEM), rarity = choice(c, 'Quality', RARITIES.filter((r) => r !== 'legendary').map((r) => [r, word(r)] as const), 'epic') as () => Rarity, role = choice(c, 'Made for', ROLES) as () => GearRole;
    button(c, 'Put on a whole outfit', () => send({ k: 'giveSet', ilvl: il(), rarity: rarity(), role: role() }));
    const s = group('A matching set'), set = choice(s, 'Set', Object.values(SETS).map((x) => [x.id, x.name] as const));
    button(s, 'Put it on', () => send({ k: 'giveSet', ilvl: 1, rarity: 'rare', set: set() }));
    const all = givable(cls), o = group('One item'), l = h('label', 'dev__field', o, { text: 'Item' }), pick = h('select', 'dev__pick', l);
    for (const [title, list] of [['With a name', all.named], ['Of the level and quality above', all.kinds]] as const) { const g = document.createElement('optgroup'); g.label = title; for (const x of list) g.append(new Option(x.name, x.id)); pick.append(g); }
    button(o, 'Into my bag', () => send({ k: 'giveItem', base: pick.value, ilvl: il(), rarity: rarity() }));

    const m = group('And');
    button(m, '10 gold', () => send({ k: 'coins', amount: 10 * GOLD }), true);
    button(m, 'Healing draughts', () => send({ k: 'giveGood', id: 'potion', n: 10 }), true);
    button(m, 'Heal me', () => send({ k: 'heal' }), true);
    button(m, 'Talent points back', () => send({ k: 'respec' }), true);
    let god = false;
    const never = button(m, 'Nothing hurts me: off', () => { god = !god; never.textContent = `Nothing hurts me: ${god ? 'on' : 'off'}`; send({ k: 'god', on: god }); }, true);
    div('set__note', m, 'More by typing: /help in the chat. Gear is put on whatever its level; what was worn goes into the bag.');
  };
}
