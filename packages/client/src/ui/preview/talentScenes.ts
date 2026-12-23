import { TREES, fillTree, goodEntry, moved, talentPoints, untaughtKnown, type ClassId } from '@frontier/shared';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

/** Talents, spellbook and bar. &class=, &level=, &tree=0..2, &points=, &tip=selector, &draft=n */
const q = new URLSearchParams(location.search);
const cls = (or: ClassId): ClassId => (q.get('class') as ClassId | null) ?? or;
const num = (k: string, or: number): number => Number(q.get(k) ?? or);

function somebody(f: Fake, or: ClassId, level: number, tree = 0, points = talentPoints(num('level', level))): ClassId {
  const c = cls(or), l = num('level', level);
  f.player(c, l);
  f.state.inv = { ...f.state.inv, coins: 14_250, goods: { potion: 4, trout: 6, bread: 11 } };
  f.state.self.combat = false; f.state.self.auto = false;
  f.teach(untaughtKnown(c, l));
  f.talents(fillTree(TREES[c][num('tree', tree)]!, num('points', points)));
  f.enemy('skirmisher', -5, -9);
  return c;
}

export const TALENT_SCENES: Record<string, Scene> = {
  talents: { freeze: 900, run(f, at, open) {
    somebody(f, 'mage', 38, 2, 24);
    at(100, () => open('KeyN'));
    // A few points laid out and not yet confirmed.
    for (let i = 0; i < num('draft', 0); i++) at(250 + i * 25, () => document.querySelector<HTMLElement>('.tal.is-open, .tal.is-some')?.click());
  } },
  /** With points of the first day. */
  talentsfirst: { freeze: 900, run(f, at, open) { somebody(f, 'warrior', 5, 0, 0); at(100, () => open('KeyN')); } },
  book: { freeze: 900, run(f, at, open) { somebody(f, 'mage', 38, 2); at(100, () => open('KeyP')); } },
  /** Both rows full, a boon on one of them, something cooling. */
  bar: { freeze: 1000, run(f, at) {
    somebody(f, 'mage', 50, 0);
    const me = f.state.me, e = f.enemy('brute', 1, -4, { level: 50 });
    e.state = 'combat'; f.target(e); f.state.self.combat = true;
    let bar = f.state.bar;
    for (const [entry, to] of [[goodEntry('bread'), 22], [goodEntry('potion'), 23]] as const) bar = moved(bar, entry, null, to);
    f.ctx.intents.setBar(bar);
    f.aura(me, 'stoked', 15_000, 12_000); f.aura(me, 'glass_ward', 20_000, 16_000);
    f.cooldown('meteor', 6400); f.cooldown('blink', 3100);
    at(300, () => f.bus.emit({ e: 'dmg', src: me.id, dst: e.id, abil: 'firebolt', amt: 412, crit: true, school: 'fire', kind: 'direct' }));
  } },
  /** Picking something up from the book and holding it over the bar. */
  drag: { freeze: 1100, run(f, at, open) {
    somebody(f, 'ranger', 30, 2);
    at(100, () => open('KeyP'));
    at(500, () => {
      const from = document.querySelectorAll<HTMLElement>('.spell:not(.is-missing)')[3]!, to = document.querySelectorAll<HTMLElement>('.hb__slot[data-slot]')[9]!;
      const mid = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true, button: 0, pointerId: 1 }; };
      // Nobody is really holding a button here, and the browser would complain.
      from.setPointerCapture = () => {};
      from.dispatchEvent(new PointerEvent('pointerdown', mid(from)));
      from.dispatchEvent(new PointerEvent('pointermove', mid(to)));
      if (q.has('drop')) from.dispatchEvent(new PointerEvent('pointerup', mid(to)));
    });
  } },
};
