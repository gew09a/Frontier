import { coinText } from '@frontier/shared';
import { CLAIM_STANDING, stageDef, stageName } from '@frontier/shared/settlements';
import { div } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { agoText, outlook, stageIcon } from '../../logic/towns.ts';
import { coinRow } from '../../parts/coins.ts';
import { button, fact, head, type Page } from './page.ts';

/** First page: what the place is, how it goes on, who looks after it, and what has happened. */
export const placePage: Page = (d, into) => {
  const { town: t, book: b, ui } = d, { all } = ui.g.state.towns, def = stageDef(t.stage);
  const top = div('town__top', into);
  div(`town__emblem ${iconClass('nd', stageIcon(t.stage))}`, top);
  const words = div('', top);
  div('town__stage', words, stageName(t.stage));
  div('town__who', words, t.steward ? `Run by ${t.steward}${b.absent >= 3 ? `, last seen ${b.absent} days ago` : ''}` : t.stage < 3 ? 'Nobody lives here for good yet' : 'Nobody runs it. It runs itself, more or less');
  if (t.need > 0) {
    const bar = div('town__bar', into);
    bar.style.setProperty('--f', String(Math.min(1, t.have / t.need)));
    div('', bar);
  }
  div('town__outlook', into, outlook(t, all));
  if (t.life < 0.5 && t.stage > 0) div('town__outlook is-bad', into, t.life < 0.15 ? 'Hardly anybody comes here any more, and it shows. Doors stand empty.' : 'Too little goes on here. If it stays like that, people will leave.');

  const facts = div('town__facts', into);
  if (def.residents > 0) fact(facts, 'People', def.residents.toLocaleString('en'));
  fact(facts, 'Busy here this week', b.hands === 1 ? 'one' : String(b.hands));
  if (b.citizens > 0) fact(facts, 'Have their home here', String(b.citizens));
  fact(facts, 'What I have done here', `${b.standing.toLocaleString('en')}${b.say ? '' : b.standing < CLAIM_STANDING && !t.steward ? ` of ${CLAIM_STANDING}` : ''}`);
  if (t.founder) fact(facts, 'Founded by', t.founder);

  const foot = div('town__acts', into);
  if (!t.steward && t.stage >= 3) {
    const ask = div('town__claim', into);
    div('', ask, b.claim.ok ? 'They need somebody who sees to things. Taxes, builders, the watch. It could be you.' : b.claim.text);
    if (b.claim.ok) { const y = button(ask, b.claim.cost > 0 ? 'Take it on for ' : 'Take it on', 'btn--big', d.busy, () => d.act({ k: 'claim', id: t.id })); if (b.claim.cost > 0) coinRow(y, b.claim.cost); }
    into.insertBefore(ask, facts);
  }
  if (b.home) { div('town__home', foot, 'My home. I wake up here.'); button(foot, 'Move out', 'btn--plain', d.busy, () => d.act({ k: 'home', id: null })); } else if (t.stage >= 3) button(foot, 'Make it my home', 'btn--plain', d.busy || ui.g.state.town !== t.id, () => d.act({ k: 'home', id: t.id })).title = 'One home for everybody: there you wake up, and there you sleep best';
  if (t.steward && !b.say) {
    const row = div('town__give', into);
    div('', row, 'Give something to the treasury');
    for (const c of [500, 2_500, 10_000]) { const x = button(row, '', 'btn--plain', d.busy || (ui.g.state.inv?.coins ?? 0) < c, () => d.act({ k: 'give', id: t.id, coins: c })); x.setAttribute('aria-label', coinText(c)); coinRow(x, c); }
  }

  head(into, 'What has happened');
  const news = div('town__news', into);
  if (b.news.length === 0) div('town__none', news, 'Nothing worth writing down.');
  for (const n of b.news) { const r = div('town__line', news); div('town__ago', r, agoText(n.ago)); div('', r, n.text); }
};
