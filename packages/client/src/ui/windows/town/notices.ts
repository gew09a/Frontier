import type { WireTask } from '@frontier/shared';
import { div } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { consider } from '../../logic/levels.ts';
import { countOf, taskGoal } from '../../logic/towns.ts';
import { coinRow } from '../../parts/coins.ts';
import { button, head, twice, type Page } from './page.ts';

const MARK = { open: 'offer', active: 'active', ready: 'ready', again: '' } as const;

/** The notice board: work to take, and work to be paid for. Read where it hangs; elsewhere one sees what one has taken on. */
export const noticesPage: Page = (d, into) => {
  const { book: b, ui } = d, { all, work } = ui.g.state.towns, level = ui.g.state.me?.level ?? 1, here = b.board !== null;
  if (!here) div('town__outlook', into, 'The board hangs on the square. Read it there, and hand in there what is done.');
  const list: readonly WireTask[] = b.board ?? work;
  if (list.length === 0) div('town__none', into, here ? 'Nobody wants anything. Come back in a while: they never want nothing for long.' : 'I have taken nothing off a notice board.');
  const order = { ready: 0, open: 1, active: 2, again: 3 };
  for (const w of [...list].sort((x, y) => order[x.state] - order[y.state])) {
    const { task: t } = w, el = div(`notice is-${w.state}`, into), top = div('notice__top', el);
    div(`notice__mark ${MARK[w.state] ? iconClass('mk', MARK[w.state]) : ''}`, top);
    div('notice__name', top, t.title);
    div(`notice__level con-${consider(t.level, level)}`, top, `Level ${t.level}`);
    div('notice__text', el, t.text);
    const goal = div('notice__goal', el);
    div('', goal, taskGoal(w, all));
    if (w.state === 'active') div('notice__count', goal, countOf(w));
    const foot = div('notice__foot', el);
    coinRow(foot, w.pay);
    div('notice__xp', foot, `+${w.xp} experience`);
    if (w.state === 'open' && here) button(foot, 'Take it', '', d.busy, () => d.act({ k: 'task', do: 'take', task: t.id }));
    if (w.state === 'ready' && here) button(foot, t.kind === 'deliver' ? 'Hand over the crate' : 'It is done', '', d.busy, () => d.act({ k: 'task', do: 'hand', task: t.id }));
    if (w.state === 'active' || (w.state === 'ready' && !here)) twice(foot, 'Give up', 'Really give it up?', d.busy, () => d.act({ k: 'task', do: 'drop', task: t.id }));
    if (w.state === 'again') div('notice__xp', foot, `Again in ${Math.ceil((w.wait ?? 0) / 60)} min`);
  }
  const mine = here ? work.filter((w) => !b.board!.some((q) => q.task.id === w.task.id)) : [];
  if (mine.length) { head(into, 'For others'); for (const w of mine) div('town__line', into, `${w.task.title}: ${taskGoal(w, all)}  ${countOf(w)}`); }
};
