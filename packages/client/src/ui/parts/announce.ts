import { titleOf } from '@frontier/shared/frontline';
import { givesPoint, schooling } from '../logic/schooling.ts';
import { AT_HOME, FINDS, NOOKS, setOf, ABILITIES, abilitiesForClass, CLASSES, DUNGEONS, FIRST_TALENT_LEVEL, HORSES, PEOPLE, PLACES, RIDE, STEEDS, type NodeId, type PlaceId } from '@frontier/shared';
import { tallyOf } from '../logic/finds.ts';
import type { ActionId } from '../../input/bindings.ts';
import { animate, div, h, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { keyOfEntry } from '../logic/barKeys.ts';
import { failText, gate, type ErrorLine } from '../logic/errors.ts';
import { lessonName, newLessons, slotLesson } from '../logic/lessons.ts';
import { nameOf, standing } from '../logic/world.ts';
import type { Part, Ui } from '../ui.ts';

const ERROR_MS = 1900, NOTICE_MS = 4200, ZONE_MS = 4200, LEVEL_MS = 5200, LEVEL_FIGHT_MS = 2800, STALE_MS = 30_000, /** From so many letters on it is a sentence. */ LONG_NAME = 24;

export interface Announcer extends Part {
  /** Until when a place name fills the top of the screen. */
  readonly titleUntil: number;
  /** The same, or my own level-up. News waits for both. */
  readonly busyUntil: number;
  /** A line of text under everything else at the top. */
  note(text: string, kind: string): void;
}

/** Everything that speaks up in the middle for a moment: errors, notices, zone names, level-ups. */
export function createAnnouncer(ui: Ui, top: HTMLElement): Announcer {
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
    const t = failText(ev.reason, def.name, CLASSES[def.classId].resource.name, def.levelReq, slotLesson(def.classId, state.self?.known ?? {}, def.id, schooling(state)));
    if (t) error(t);
  });

  // ── Notices ──
  const noteEl = div('note', top);
  const noteText = textOf(noteEl), noteShown = shownOf(noteEl);
  noteShown(false);
  let noteUntil = 0;
  const note = (text: string, kind: string) => {
    noteText(text);
    noteEl.dataset.kind = kind;
    noteShown(true);
    noteUntil = performance.now() + NOTICE_MS;
    if (!ui.calm) animate(noteEl, [{ opacity: 0, translate: '0 -8px' }, { opacity: 1, translate: '0 0' }], 180);
  };
  ui.on('local:notice', (ev) => {
    if (ev.kind === 'error') { error(ev.text); return; }
    // In the living world, parts/moments.ts knows what is really news.
    if (ev.kind === 'zone') { if (!state.world) card(ev.text); return; }
    // So does the siege, and it adds what the server says to its own banner.
    if (ev.kind === 'siege') return;
    // Small talk goes to the chat log only, and the quest tracker has its own way of telling.
    if (ev.kind === 'info' || ev.kind === 'quest') return;
    note(ev.text, ev.kind);
  });

  // ── Zone card ──
  const zoneEl = div('zone', top);
  const zoneName = textOf(div('zone__name', zoneEl)), zoneSub = textOf(div('zone__sub', zoneEl)), zoneShown = shownOf(zoneEl);
  zoneShown(false);
  let zoneUntil = 0, lvUntil = 0;
  /** The second world: a rank comes with the banner that has been held, and what happened to the banner is still to be said. */
  let after: { text: string; sub: string; kind: string; at: number } | null = null;
  const card = (text: string, sub = '', kind = '') => {
    if (performance.now() < lvUntil) { if (!AT_HOME) after = { text, sub, kind, at: performance.now() }; return; }
    zoneEl.dataset.kind = kind;
    zoneName(text);
    if (!AT_HOME) zoneEl.classList.toggle('is-long', text.length > LONG_NAME);
    zoneSub(sub);
    zoneShown(true);
    zoneUntil = performance.now() + ZONE_MS;
    animate(zoneEl, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }]
      : [{ opacity: 0, letterSpacing: '.02em' }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], ZONE_MS, 'linear');
  };
  // Respawns and teleports inside a zone also arrive as zone messages; those are not news. Nor is
  // anybody interested mid-fight.
  let named: string | null = null;
  /** In the open world the place I stand in is the better title, and the map arrives a moment later. */
  let zoneAt = 0;
  const enterZone = () => {
    if (!state.zoneDef || state.zone === named || state.self?.combat) return;
    named = state.zone;
    if (state.zone === 'frontier') zoneAt = performance.now() + 1500; else card(state.zoneDef.name, state.dungeon ? DUNGEONS[state.dungeon.id].blurb : '');
  };
  ui.on('local:dungeon', ({ was }) => {
    const d = state.dungeon;
    if (!d || d.endedAt === null || !was || was.endedAt !== null) return;
    const s = Math.round((d.endedAt - d.startedAt) / 1000), down = Object.values(d.bosses).filter((b) => b === 'down').length;
    card(DUNGEONS[d.id].ending, `${DUNGEONS[d.id].name}, done in ${Math.floor(s / 60)} minutes ${s % 60} seconds. ${down} of ${Object.keys(d.bosses).length} laid to rest`, 'found');
  });
  let node: NodeId | null = null;
  const visited = new Set<NodeId>();
  const watchNode = (now: number) => {
    if (state.currentNode !== node) {
      node = state.currentNode;
      const n = node && state.world?.nodes.get(node);
      if (node && n && !visited.has(node) && !state.self?.combat) {
        visited.add(node);
        zoneAt = 0;
        card(nameOf(node), standing(n));
      }
    }
    if (zoneAt && now > zoneAt) { zoneAt = 0; if (state.zoneDef) card(state.zoneDef.name); }
  };
  // ── A place, for the first time ──
  /** The experience for it comes in the same breath, before or after. */
  let found: { name: string; what: string; at: number } | null = null, gained = 0, gainedAt = -1e9;
  ui.on('discovered', (ev) => { found = { name: PLACES[ev.area].name, what: 'Discovered', at: performance.now() }; });
  ui.on('nook', (ev) => { const n = NOOKS.find((o) => o.id === ev.id); if (n) found = { name: n.title, what: n.line, at: performance.now() }; });
  ui.on('found', (ev) => {
    const f = FINDS[ev.id], set = f && setOf(f);
    if (!f || ev.how === 'done') return;
    const t = tallyOf(state.finds, f.region);
    if (ev.how === 'set' && set) card(set.name, `All ${set.members.length} are there`, 'found');
    else found = { name: f.text.who?.name ?? (set ? set.name : f.name), what: `Found, ${t.have} of ${t.of} in ${t.name}`, at: performance.now() };
  });
  ui.on('xp', (ev) => { if (ev.reason === 'discovery') { gained = ev.amt; gainedAt = performance.now(); } });
  const watchFound = (now: number) => {
    // It waits for the experience, for a bigger title, and for the end of a fight. Too long, and it is no news any more.
    if (!found || now < found.at + 120) return;
    const old = now - found.at > STALE_MS;
    if (!old && (now < Math.max(zoneUntil, lvUntil) || state.self?.combat)) return;
    if (!old) card(found.name, `${found.what}${Math.abs(gainedAt - found.at) < 1000 ? `. +${gained} experience` : ''}`, 'found');
    found = null;
  };
  // Not when the server moves me: while the scenery is built nobody can read it.
  ui.on('local:arrived', enterZone);
  // The HUD is mounted while entering the world, just before the event for the first zone.
  if (state.me) enterZone();

  // ── Level up ──
  const lvEl = div('lvup feat', top);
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
    lvTitle(AT_HOME ? `Level ${ev.lvl}` : `Rank ${ev.lvl}: ${titleOf(ev.lvl)}`);
    gains.replaceChildren();
    if (AT_HOME) for (const [n, what] of [[c.hp.perLevel, 'Health'], [c.power.perLevel, 'Power'], [c.armor.perLevel, 'Armor']] as const) h('span', 'lvup__gain', gains, { text: `+${Math.round(n)} ${what}` });
    if (givesPoint(ev.lvl)) h('span', 'lvup__gain', gains, { text: '+1 Talent point' });
    const news = (icon: string, what: string, how: string, family: 'ab' | 'gl' | 'gd' = 'ab') => {
      const row = div('lvup__new', gains);
      div(`lvup__icon ${iconClass(family, icon)}`, row);
      const t = div('', row);
      div('lvup__what', t, what);
      div('lvup__how', t, how);
    };
    const known = state.self?.known ?? {}, lessons = newLessons(cls, known, ev.lvl);
    // Where nobody teaches, a level brings its ability with it.
    for (const a of abilitiesForClass(cls)) if (a.levelReq === ev.lvl && known[a.id] && ev.lvl > 1) news(a.id, a.name, `Press ${keyOfEntry(state.bar, a.id, ui.key)}`);
    if (AT_HOME && lessons[0]) news(lessons[0].abil, lessons.length > 1 ? `${lessons.length} new lessons` : lessonName(lessons[0]), lessons.length > 1 ? `${lessons.map(lessonName).join(', ')}. See your trainer` : 'Your trainer will teach you now');
    if (AT_HOME && HORSES && ev.lvl === RIDE.level && !STEEDS.some((s) => state.inv?.goods[s.good])) news(STEEDS[0]!.good, 'You can have a horse', `${PEOPLE.hettie.name} in Larkwell sells them, from ${STEEDS[0]!.price / 100} silver`, 'gd');
    if (ev.lvl === FIRST_TALENT_LEVEL) news('talents', 'Your first talent point', `Press ${ui.key('talents')} to decide what becomes of you`, 'gl');
    lvShown(true);
    if (AT_HOME) zoneUntil = 0;
    const ms = state.self?.combat ? LEVEL_FIGHT_MS : LEVEL_MS;
    lvUntil = performance.now() + ms;
    animate(lvEl, ui.calm ? [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }]
      : [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1.08, offset: 0.045 }, { scale: 1, offset: 0.08 }, { opacity: 1, offset: 0.9 }, { opacity: 0, scale: 1 }], ms, 'linear');
    if (!ui.calm) animate(rays, [{ rotate: '0deg' }, { rotate: '40deg' }], ms, 'linear');
  });

  return {
    get titleUntil() { return zoneUntil; },
    get busyUntil() { return Math.max(zoneUntil, lvUntil); },
    note,
    update(_dt, now) {
      watchNode(now);
      watchFound(now);
      if (now > errUntil) errShown(false);
      if (now > noteUntil) noteShown(false);
      if (now > zoneUntil) zoneShown(false);
      if (now > lvUntil) lvShown(false);
      if (after && now > lvUntil) { const a = after; after = null; if (now - a.at < STALE_MS) card(a.text, a.sub, a.kind); }
    },
  };
}
