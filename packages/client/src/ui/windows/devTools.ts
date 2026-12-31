import { AT_HOME, ITEM_BASES, RARITIES, SETS, TREES, UNIQUES, usableBy, type ClassId, type DevCommand, type GearRole, type Rarity } from '@frontier/shared';
import { div, h } from '../dom.ts';
import type { Ui } from '../ui.ts';
import { button, choice, group, note, number, tick } from './dev/kit.ts';
import type { DeskPanel } from './dev/panel.ts';
import type { Win } from './manager.ts';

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

/** Level, gear, money. Returns what brings it up to date when it is opened. */
function gearPage(ui: Ui, into: HTMLElement): () => void {
  const { state, intents } = ui.g, send = (cmd: DevCommand): void => intents.dev(cmd);
  let builtFor = '';
  return () => {
    const cls = state.classId ?? 'warrior', level = state.me?.level ?? 1;
    if (builtFor === cls) return;
    builtFor = cls;
    into.replaceChildren();
    const a = group(into, 'Level'), lv = number(a, 'Level', 1, TOP, level);
    button(a, 'Set level', () => send({ k: 'level', level: lv.value }));
    const b = group(into, 'Ready to play at that level'), tree = choice(b, 'Talents', TREES[cls].map((t) => [t.name, t.name] as const), TREES[cls].find((t) => t.role === 'damage')?.name), travel = tick(b, 'Take me to a zone for it');
    button(b, 'Make me ready', () => send({ k: 'ready', level: lv.value, tree: tree.value, ...(travel.el.checked ? {} : { stay: true }) }));
    note(b, 'The level above, with its abilities, talents, a rare outfit, coins and food.');

    const c = group(into, 'Gear'), il = number(c, 'Item level', 1, BEST_ITEM, level), rarity = choice(c, 'Quality', RARITIES.filter((r) => r !== 'legendary').map((r) => [r, word(r)] as const), 'epic'), role = choice(c, 'Made for', ROLES);
    button(c, 'Put on a whole outfit', () => send({ k: 'giveSet', ilvl: il.value, rarity: rarity.value as Rarity, role: role.value as GearRole }));
    const s = group(into, 'A matching set'), set = choice(s, 'Set', Object.values(SETS).map((x) => [x.id, x.name] as const));
    button(s, 'Put it on', () => send({ k: 'giveSet', ilvl: 1, rarity: 'rare', set: set.value }));
    const all = givable(cls), o = group(into, 'One item'), l = h('label', 'dev__field', o, { text: 'Item' }), pick = h('select', 'dev__pick', l);
    for (const [title, list] of [['With a name', all.named], ['Of the level and quality above', all.kinds]] as const) { const g = document.createElement('optgroup'); g.label = title; for (const x of list) g.append(new Option(x.name, x.id)); pick.append(g); }
    button(o, 'Into my bag', () => send({ k: 'giveItem', base: pick.value, ilvl: il.value, rarity: rarity.value as Rarity }));

    const t = group(into, 'Trades'), hand = number(t, 'Hand in both', 1, 50, Math.max(1, level));
    button(t, 'Teach me', () => send({ k: 'craft', hand: hand.value }));
    button(t, '60 of every material', () => send({ k: 'craft', stores: 60 }), true);
    note(t, 'What one can make goes by the hand: at 50 there is nothing one could not.');

    const m = group(into, 'And'), coins = number(m, 'Gold', 1, 100, 10);
    button(m, 'Into my purse', () => send({ k: 'coins', amount: coins.value * GOLD }), true);
    button(m, 'Healing draughts', () => send({ k: 'giveGood', id: 'potion', n: 10 }), true);
    button(m, 'Food', () => send({ k: 'giveGood', id: 'stew', n: 10 }), true);
    note(m, 'More by typing: /help in the chat. Gear is put on whatever its level; what was worn goes into the bag.');
  };
}
/** Where dev commands are for everybody (a server that runs for building the game) there is no desk, and so its few switches stand below. */
function morePage(ui: Ui, into: HTMLElement): void {
  const send = (cmd: DevCommand): void => ui.g.intents.dev(cmd), m = group(into, 'Myself');
  button(m, 'Heal me', () => send({ k: 'heal' }), true);
  button(m, 'Talent points back', () => send({ k: 'respec' }), true);
  tick(m, 'Nothing hurts me', false, (on) => send({ k: 'god', on }));
}

/**
 * The window "Developer". It is made only once the server has said that I may (`welcome.dev`), and becomes the desk of the one who
 * runs the game when it says that I am he (`devSelf`): that part is fetched then, and nobody else ever sees a word of it. In the
 * second world whoever may give dev commands has its pages as well, without those of the desk.
 */
export function createDevTools(ui: Ui): void {
  const { state } = ui.g;
  let win: Win | null = null, panel: DeskPanel | null = null, coming = false, plain = (): void => {};
  const make = (): void => {
    if (win || !state.dev) return;
    const w = win = ui.windows.create({ id: 'dev', title: 'Developer', onOpen: () => { if (panel) panel.draw(); else if (AT_HOME) plain(); else fetchPanel(); } });
    // A number typed in here is no ability.
    w.el.dataset.keys = 'own';
    w.el.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) e.stopPropagation();
      if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); ui.windows.toggle('dev', false); }
    });
    // In the second world the pages are the same for everybody who may have them; which of them there are is asked when it is first opened.
    if (!AT_HOME) return;
    const gear = div('', w.body);
    plain = gearPage(ui, gear);
    morePage(ui, div('', w.body));
  };
  const fetchPanel = (): void => {
    if (panel || coming) return;
    coming = true;
    void import('./dev/panel.ts').then((m) => { panel = m.createDeskPanel(ui, win!, (into) => gearPage(ui, into)); }, () => { coming = false; });
  };
  ui.on('local:zone', make);
  ui.on('local:desk', () => {
    if (!state.desk || panel || coming) return;
    make();
    fetchPanel();
  });
}
