import { ABILITIES, abilitiesForClass, CLASSES } from '@frontier/shared';
import type { ActionId } from '../../input/bindings.ts';
import { animate, div, h, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { failText, gate, type ErrorLine } from '../logic/errors.ts';
import type { Part, Ui } from '../ui.ts';

const ERROR_MS = 1900, NOTICE_MS = 4200, ZONE_MS = 4200, LEVEL_MS = 5200, LEVEL_FIGHT_MS = 2800;

/** Everything that speaks up in the middle for a moment: errors, notices, zone names, level-ups. */
export function createAnnouncer(ui: Ui): Part {
  const { state } = ui.g;

  // ── Why that key press did nothing ──
  const errEl = div('err', ui.layers.dock);
  errEl.setAttribute('role', 'status');
  const errText = textOf(errEl), errShown = shownOf(errEl);
  errShown(false);
  const line: ErrorLine = { text: '', at: -1e9 };
  let errUntil = 0;
  const error = (text: string) => {
    const now = performance.now();
    const what = gate(line, text, now);
    if (what === 'drop') return;
    errText(text);
    errShown(true);
    errUntil = now + ERROR_MS;
    if (!ui.calm) animate(errEl, what === 'show' ? [{ scale: 1.14 }, { scale: 1 }] : [{ translate: '-4px 0' }, { translate: '4px 0' }, { translate: '0 0' }], 130);
  };
  ui.on('local:castFail', (ev) => {
    const def = ABILITIES[ev.abil];
    if (!def) return;
    const t = failText(ev.reason, def.name, CLASSES[def.classId].resource.name, def.levelReq);
    if (t) error(t);
  });

  // Zone card, level-up and notices share one column, so they push each other down instead of overlapping.
  const top = div('top', ui.layers.dock);

  // ── Notices ──
  const noteEl = div('note', top);
  const noteText = textOf(noteEl), noteShown = shownOf(noteEl);
  noteShown(false);
  let noteUntil = 0;
  ui.on('local:notice', (ev) => {
    if (ev.kind === 'error') { error(ev.text); return; }
    if (ev.kind === 'zone') { card(ev.text); return; }
    // Small talk goes to the chat log only.
    if (ev.kind === 'info') return;
    noteText(ev.text);
    noteEl.dataset.kind = ev.kind;
    noteShown(true);
    noteUntil = performance.now() + NOTICE_MS;
    if (!ui.calm) animate(noteEl, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], 180);
  });

  // ── Zone card ──
  const zoneEl = div('zone', top);
  const zoneName = textOf(div('zone__name', zoneEl)), zoneShown = shownOf(zoneEl);
  zoneShown(false);
  let zoneUntil = 0, lvUntil = 0;
  const card = (text: string) => {
    if (performance.now() < lvUntil) return;
    zoneName(text);
    zoneShown(true);
    zoneUntil = performance.now() + ZONE_MS;
    animate(zoneEl, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }]
      : [{ opacity: 0, letterSpacing: '.02em' }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], ZONE_MS, 'linear');
  };
  // Respawns and teleports inside a zone also arrive as zone messages; those are not news. Nor is
  // anybody interested mid-fight.
  let named: string | null = null;
  const enterZone = () => {
    if (!state.zoneDef || state.zone === named || state.self?.combat) return;
    named = state.zone;
    card(state.zoneDef.name);
  };
  ui.on('local:zone', enterZone);
  // The HUD is mounted while entering the world, just before the event for the first zone.
  if (state.me) enterZone();

  // ── Level up ──
  const lvEl = div('lvup', top);
  lvEl.setAttribute('role', 'status');
  const lvShown = shownOf(lvEl);
  lvShown(false);
  const rays = div('lvup__rays', lvEl);
  const lvTitle = textOf(div('lvup__title', lvEl));
  const gains = div('lvup__gains', lvEl);
  ui.on('level', (ev) => {
    const cls = state.classId;
    if (ev.id !== state.me?.id || !cls) return;
    const c = CLASSES[cls];
    lvTitle(`Level ${ev.lvl}`);
    gains.replaceChildren();
    for (const [n, what] of [[c.hp.perLevel, 'Health'], [c.power.perLevel, 'Power'], [c.armor.perLevel, 'Armor']] as const) h('span', 'lvup__gain', gains, { text: `+${Math.round(n)} ${what}` });
    for (const a of abilitiesForClass(cls)) {
      if (a.levelReq !== ev.lvl) continue;
      const row = div('lvup__new', gains);
      div(`lvup__icon ${iconClass('ab', a.id)}`, row);
      const t = div('', row);
      div('lvup__what', t, a.name);
      div('lvup__how', t, `New ability. Press ${ui.key(`slot${a.slot}` as ActionId)}`);
    }
    lvShown(true);
    zoneUntil = 0;
    const ms = state.self?.combat ? LEVEL_FIGHT_MS : LEVEL_MS;
    lvUntil = performance.now() + ms;
    animate(lvEl, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }]
      : [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1.08, offset: 0.045 }, { scale: 1, offset: 0.08 }, { opacity: 1, offset: 0.9 }, { opacity: 0, scale: 1 }], ms, 'linear');
    if (!ui.calm) animate(rays, [{ rotate: '0deg' }, { rotate: '40deg' }], ms, 'linear');
  });

  return {
    update(_dt, now) {
      if (now > errUntil) errShown(false);
      if (now > noteUntil) noteShown(false);
      if (now > zoneUntil) zoneShown(false);
      if (now > lvUntil) lvShown(false);
    },
  };
}
