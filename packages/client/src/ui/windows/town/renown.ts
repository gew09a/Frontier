import { BUILDINGS, TOP_STEP, TRACKS, TRACK_IDS, policyRoom, stepsTaken, studyCost } from '@frontier/shared/settlements';
import { div } from '../../dom.ts';
import { minutesText } from '../../logic/towns.ts';
import { coinRow } from '../../parts/coins.ts';
import { button, twice, type Page } from './page.ts';

/** Third page: what the place is known for, and what everybody in its country has from it. */
export const renownPage: Page = (d, into) => {
  const { town: t, book: b } = d, stands = (id: string): boolean => b.built.some((q) => q.kind === id && !q.shut && !q.harmed), room = policyRoom(t.stage, stands('seat')), used = stepsTaken(t.policy);
  div('town__outlook', into, room === 0 ? 'A village can be known for something, and a town for more. A hamlet is known for its mud.' : `Whatever ${t.name} is known for helps everybody in its country. It can hold ${room} ${room === 1 ? 'step' : 'steps'}, and has taken ${used}.`);
  for (const id of TRACK_IDS) {
    const def = TRACKS[id], step = t.policy[id] ?? 0, now = b.study?.track === id ? b.study : null, box = div(`renown ${step > 0 ? 'is-on' : ''}`, into);
    const top = div('renown__top', box);
    div('renown__name', top, def.name);
    const pips = div('renown__pips', top);
    for (let i = 0; i < TOP_STEP; i++) div(i < step ? 'is-done' : now && i === step ? 'is-now' : '', pips);
    if (step > 0) div('renown__has', box, def.steps[step - 1]!);
    if (now) { const bar = div('town__bar', box); bar.style.setProperty('--f', String(1 - now.left / Math.max(1, now.whole))); div('', bar); div('town__ago', box, `Another ${minutesText(now.left)}`); } else if (step < TOP_STEP) div('renown__next', box, `${step > 0 ? 'Next: ' : ''}${def.steps[step]!}`);
    if (b.say === null) continue;
    const acts = div('town__acts', box);
    if (!now && step < TOP_STEP) {
      const { cost, minutes } = studyCost(step + 1), why = b.study ? 'One thing after the other' : !stands(def.needs) ? `Takes ${BUILDINGS[def.needs].name.toLowerCase()} with its doors open` : used >= room ? 'No room for more' : b.treasury < cost ? 'The treasury cannot pay for it' : null;
      if (why) div('build__pick', acts, why); else { const x = button(acts, `Go for it, ${minutesText(minutes * 60_000)}, `, '', d.busy, () => d.act({ k: 'study', id: t.id, track: id })); coinRow(x, cost); }
    }
    if (step > 0 && b.say === 'steward') twice(acts, 'Give up a step', 'It is gone for good. Sure?', d.busy, () => d.act({ k: 'forget', id: t.id, track: id }));
  }
};
