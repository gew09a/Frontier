import type { ActionId } from '../../input/bindings.ts';
import { nodesNear } from '@frontier/shared/crafts';
import { craftStore } from '../../game/craftStore.ts';
import { ABILITIES, AREAS, AT_HOME, HORSES, HORSE_DEALERS, INVENTORY_SIZE, PEOPLE, STEEDS, TALES, isSteed, trainerOf, type ClassId } from '@frontier/shared';
import { animate, div, h, keepFocusOut, shownOf } from '../dom.ts';
import { GUIDE, HINTS, nextStep, type GuideView, type StepId } from '../logic/guide.ts';
import { FRONT_PLAN, FRONT_TALES, helpFor, isCrude } from '@frontier/shared/frontline';
import { horseHint, nextHorseStep, nextValeStep, VALE_GUIDE, valeHint, type HorseStepId, type ValeStepId, type ValeView } from '../logic/guideVale.ts';
import { lessonRows } from '../logic/lessons.ts';
import { junkOf } from '../logic/money.ts';
import { groundHere } from '../frontline/post.ts';
import { FRONT_GUIDE, frontHint, nextFrontStep, type FrontGuideView, type FrontStepId } from '../frontline/guide.ts';
import type { Part, Ui } from '../ui.ts';

const KEYS = { frontier: 'frontier.guide', briarvale: 'frontier.guide.vale', continent: 'frontier.guide.front' } as const;
/** From this level on nobody is new any more. */
const GROWN_UP = { frontier: 4, briarvale: 6 } as const;
const FOE_M = 24, LOOT_M = 14, VEIN_M = 13;
/** A step that was done in passing should not flash by, and the next one should not trip over it. */
const CALM_MS = 900;
/** What can wait (a lesson, a counter) is said for so long, and then again when one is near the person. It used to stand in the corner for a quarter of an hour. */
const SAID_MS = 16_000, NEAR_M = 45;
/** The horse: its own note, long after the others. So long it stands there, and so near one has to be to whoever sells them. */
const HORSE_KEY = 'frontier.guide.horse', HORSE_MS = 45_000, SELLER_M = 30;
const SELLERS = HORSES ? Object.values(PEOPLE).filter((p) => p.id === 'hettie' || HORSE_DEALERS.has(p.id)) : [];
const TRADERS = Object.values(PEOPLE).filter((p) => p.vendor && Object.hasOwn(AREAS, p.area));
/** Windows that say more than a hint could, or stand where it would be. */
const COVERS = ['offers', 'talk', 'shop', 'trainer', 'bank', 'map', 'vale', 'character', 'log'] as const;

/** What a player has behind them, whichever character it was with: a second one does not need all of it again. */
function load<S extends string>(key: string, all: readonly S[]): Set<S> {
  try { return new Set((JSON.parse(localStorage.getItem(key) ?? '[]') as string[]).filter((s): s is S => (all as readonly string[]).includes(s))); } catch { return new Set(); }
}
const save = (key: string, done: ReadonlySet<string>): void => { try { localStorage.setItem(key, JSON.stringify([...done])); } catch { /* private window: the hints come again */ } };

/** What a caster and an archer have from the first day to get somebody off them. A warrior wants him there. */
const ROOM: Readonly<Partial<Record<ClassId, string>>> = { mage: 'frost_nova', ranger: 'disengage' };
const AT_ME_M = 4.5, PLACE_M = 60;
/** A note in the corner that says what a new player could do next. In Briarvale and in the frontier, each in its own words. */
export function createGuide(ui: Ui): Part {
  const { state } = ui.g;
  const el = div('guide', ui.layers.dock);
  const card = div('guide__card', el);
  card.setAttribute('role', 'status');
  const close = h('button', 'guide__x', card, { type: 'button', tabindex: '-1', 'aria-label': 'No more hints' });
  close.textContent = '×';
  keepFocusOut(close);
  const title = div('guide__h', card), text = div('guide__t', card);
  const show = shownOf(el);
  /** What stands below it goes by how high it is: hints are of three lines or of four. Asked once for each, for the browser has to lay out the page for it. */
  let measured = false;
  const shown = (on: boolean): void => { show(on); if (on && !measured) { measured = true; ui.layers.dock.style.setProperty('--guide', `${el.offsetHeight}px`); } };
  shown(false);

  const war = load(KEYS.frontier, GUIDE), vale = load(KEYS.briarvale, VALE_GUIDE), front = load(KEYS.continent, FRONT_GUIDE);
  const saved = { frontier: war.size, briarvale: vale.size, continent: front.size };
  let step: StepId | ValeStepId | FrontStepId | null = null, place: keyof typeof KEYS = 'frontier', changeAt = 0, look = 0;
  let lastX = NaN, lastZ = NaN;
  /** How long these two have been up. */
  const up = { trainer: 0, junk: 0 };
  const v: GuideView = { walked: 0, log: [], handedIn: 0, kills: 0, foeNear: false, lootNear: false, looted: false, sawMap: false };
  const w: ValeView = { walked: 0, talked: false, tales: 0, ready: 0, hunts: 0, told: 0, kills: 0, foeNear: false, lootNear: false, looted: false, lessons: 0, learned: false, junk: 0, traded: false, vein: null, took: false };
  ui.on('xp', (ev) => { if (ev.reason === 'kill') v.kills++; else if (ev.reason !== 'discovery') v.handedIn++; });
  ui.on('loot', (ev) => { if (ev.from !== 'quest' && ev.from !== 'shop') v.looted = true; });
  ui.on('local:talk', () => { w.talked = true; });
  // The first one is a present, and says nothing about where to get the others.
  ui.on('learned', () => { if (state.trainer !== null) w.learned = true; });
  ui.on('local:shop', () => { if (state.shop) w.traded = true; });
  ui.on('local:zone', () => { v.kills = v.handedIn = 0; v.looted = false; });
  let horse: HorseStepId | null = null, horseAt = 0, rode = load(HORSE_KEY, ['ride'] as const).has('ride');
  const horseUp = { sells: 0, ride: 0 }, hasRidden = (): void => { rode = true; save(HORSE_KEY, new Set(['ride'])); };
  close.addEventListener('click', () => { if (horse) { hasRidden(); return; } if (place === 'continent') for (const s of FRONT_GUIDE) front.add(s); else if (place === 'frontier') for (const s of GUIDE) war.add(s); else for (const s of VALE_GUIDE) vale.add(s); });

  const keys: Readonly<Record<string, () => string[]>> = {
    walk: () => (['forward', 'strafeLeft', 'back', 'strafeRight'] as ActionId[]).map((a) => ui.key(a)),
    turn: () => [ui.key('turnLeft', true), ui.key('turnRight', true)],
    room: () => { const k = ROOM[state.classId ?? 'warrior'], i = k ? state.bar.indexOf(k) : -1; return i < 0 ? [] : [ui.key(`slot${i + 1}` as ActionId)]; },
    interact: () => [ui.key('interact')], targetNext: () => [ui.key('targetNext')],
    ride: () => [ui.key('ride')], slots: () => [ui.key('slot1'), ui.key('slot2')], book: () => [ui.key('spellbook')], talents: () => [ui.key('talents')], map: () => [ui.key('map')], horn: () => [ui.key('town')], stores: () => [ui.key('stores')], enter: () => [ui.key('chat')],
  };
  const write = (hint: { title: string; text: string }) => {
    title.textContent = hint.title; measured = false;
    text.replaceChildren(...hint.text.split(/(\{\w+\})/).flatMap((part): Node[] => {
      const caps = /^\{(\w+)\}$/.exec(part)?.[1];
      if (!caps) return [document.createTextNode(part)];
      const wrap = document.createElement('span');
      for (const k of keys[caps]!()) div('keycap', wrap, k);
      return [wrap];
    }));
  };

  const see = () => {
    const me = state.me!, cls = state.classId;
    w.walked = v.walked; w.kills = v.kills; w.looted = v.looted; w.foeNear = v.foeNear; w.lootNear = v.lootNear;
    w.told = state.tales.done.size;
    w.tales = state.tales.log.length;
    w.ready = w.hunts = 0;
    for (const t of state.tales.log) { const d = TALES[t.id]; if (!d || d.goals.every((g) => g.t === 'talk')) continue; if (t.status === 'ready') w.ready++; else if (d.goals.some((g) => g.t === 'kill')) w.hunts++; }
    w.lessons = cls && state.self ? lessonRows(cls, state.self.known, me.level, state.inv?.coins ?? 0).now.filter((r) => r.state === 'open').length : 0;
    w.junk = junkOf(state.inv?.goods ?? {}).n;
    w.took ||= Object.keys(craftStore.state.taken).length > 0 || state.crafts.now.length > 0;
    w.vein = w.took ? null : nodesNear('briarvale', me.x, me.z, VEIN_M)[0]?.material.name ?? null;
    const near = (p: { x: number; z: number }): boolean => Math.hypot(p.x - me.x, p.z - me.z) < NEAR_M;
    if (up.trainer > SAID_MS && !(cls && near(PEOPLE[trainerOf(cls)]))) w.lessons = 0;
    if (up.junk > SAID_MS && !TRADERS.some(near)) w.junk = 0;
  };

  /** True while the note belongs to the horse. */
  const aboutHorses = (now: number): boolean => {
    const me = state.me, out = state.zone === 'continent';
    // Over there he is told of his horse when he needs it, and not before anything else (frontline/guide.ts).
    if (!AT_HOME) return false;
    if (!me || rode || (!out && state.zone !== 'briarvale')) return false;
    if (now < horseAt) return horse !== null;
    horseAt = now + 200;
    if (isSteed(me.mount)) { hasRidden(); horse = null; shown(false); return false; }
    const seller = SELLERS.find((p) => Object.hasOwn(AREAS, p.area) !== out && Math.hypot(p.x - me.x, p.z - me.z) < SELLER_M), owns = STEEDS.some((s) => state.inv?.goods[s.good]);
    const next = nextHorseStep({ level: me.level, owns, sellerNear: seller !== undefined, rode }), want = next && horseUp[next] < HORSE_MS && !state.self?.combat && me.state !== 'dead' && !COVERS.some((id) => ui.windows.isOpen(id)) ? next : null;
    if (want) horseUp[want] += 200;
    if (want === horse) return horse !== null;
    horse = want; step = null; changeAt = 0;
    if (horse) write(horseHint(horse, seller?.name));
    shown(horse !== null);
    if (!horse) return false;
    animate(card, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-24px 0' }, { opacity: 1, translate: '0 0' }], 260);
    return true;
  };

  /** The same for the second world. */
  const f: FrontGuideView = { walked: 0, tales: 0, told: 0, talked: false, kills: 0, looted: false, took: false, rode: false, blown: false, foeNear: false, lootNear: false, vein: null, hornHeard: false, room: null, madeRoom: false, helped: null, hallDone: false, behind: false, low: false, toSell: false, traded: false, tired: new Set() };
  const stood = new Map<FrontStepId, number>(), tired = f.tired as Set<FrontStepId>;
  const first = AT_HOME ? '' : PEOPLE[FRONT_TALES.find((t) => t.page === 1)!.giver].name;
  const seeFront = (): void => {
    const me = state.me!;
    f.walked = v.walked; f.kills = v.kills; f.looted = v.looted; f.foeNear = v.foeNear; f.lootNear = v.lootNear; f.talked = w.talked;
    f.told = state.tales.done.size; f.tales = state.tales.log.length;
    f.took ||= Object.keys(craftStore.state.taken).length > 0; f.rode = rode ||= isSteed(me.mount); f.blown ||= state.squad.squad !== null;
    f.vein = null; let near = VEIN_M;
    if (!f.took) for (const e of state.entities.values()) if (e.def === 'node') { const d = Math.hypot(e.x - me.x, e.z - me.z); if (d < near) { near = d; f.vein = e.name; } }
    const own = ROOM[state.classId ?? 'warrior'];
    f.madeRoom ||= own !== undefined && state.cooldownEnd(own) > 0;
    f.room = own && state.self?.known[own] && state.bar.includes(own) && me.hp < me.maxHp * 0.75 && [...state.entities.values()].some((e) => e.hostile && e.state !== 'dead' && e.target === me.id && Math.hypot(e.x - me.x, e.z - me.z) < AT_ME_M) ? ABILITIES[own]!.name : null;
    const place = FRONT_PLAN.nodes.find((n) => state.front?.nodes.get(n.id)?.phase === 'enemy' && Math.hypot(n.x - me.x, n.z - me.z) < n.r + PLACE_M);
    f.hallDone ||= state.halls.list.some((h) => h.done > 0 || h.cold !== undefined || h.broken);
    f.helped = place && !state.self?.combat ? helpFor(state.halls.list, place.id) : null;
    f.low ||= state.low; f.behind = !f.low && state.deep.on && !me.mount && !state.self?.combat && groundHere(me.x, me.z)?.cut === true;
    f.traded = w.traded; const inv = state.inv;
    // The first spoils, something found that he does not wear, or hardly any room left.
    f.toSell = !f.traded && !!inv && (junkOf(inv.goods).n >= 2 || inv.bag.some((i) => !isCrude(i) && !i.made) || inv.bag.length >= INVENTORY_SIZE - 4);
    f.hornHeard = !f.blown && document.querySelector('.horn:not([hidden])') !== null && state.squad.squad === null;
  };

  return {
    update(_dt, now) {
      if (aboutHorses(now)) return;
      const me = state.me, zone = state.zone;
      if (!me || (zone !== 'frontier' && zone !== 'briarvale' && (zone !== 'continent' || AT_HOME)) || (zone !== 'continent' && me.level >= GROWN_UP[zone])) { shown(false); return; }
      if (zone !== place) { place = zone; step = null; changeAt = 0; shown(false); }
      const done: ReadonlySet<string> = zone === 'continent' ? front : zone === 'frontier' ? war : vale, all = (zone === 'continent' ? FRONT_GUIDE : zone === 'frontier' ? GUIDE : VALE_GUIDE).length;
      if (saved[zone] === all) { shown(false); return; }
      if (now < look) return;
      look = now + 200;
      const moved = Math.hypot(me.x - lastX, me.z - lastZ);
      if (moved < 5) v.walked += moved;
      lastX = me.x; lastZ = me.z;
      v.log = state.quests.log;
      v.sawMap ||= ui.windows.isOpen('map');
      v.foeNear = v.lootNear = false;
      for (const e of state.entities.values()) {
        const d = Math.hypot(e.x - me.x, e.z - me.z);
        if (e.lootable && d < LOOT_M) v.lootNear = true;
        else if (e.hostile && e.state !== 'dead' && d < FOE_M) v.foeNear = true;
      }
      if (zone === 'briarvale') see(); else if (zone === 'continent') seeFront();
      const next = zone === 'continent' ? nextFrontStep(f, front) : zone === 'frontier' ? nextStep(v, war) : nextValeStep(w, vale);
      if (done.size !== saved[zone]) { saved[zone] = done.size; save(KEYS[zone], done); }
      // While talking, dead or reading the map there is something better to look at.
      const on = step !== null && me.state !== 'dead' && !COVERS.some((id) => ui.windows.isOpen(id));
      shown(on);
      if (on && (step === 'trainer' || step === 'junk')) up[step] += 200;
      if (on && zone === 'continent' && step !== 'walk' && step !== 'talk' && step !== 'accept' && step !== 'follow') { const s = step as FrontStepId, t = (stood.get(s) ?? 0) + 200; stood.set(s, t); if (t > HORSE_MS) tired.add(s); }
      if (next === step) { changeAt = 0; return; }
      if (changeAt === 0) { changeAt = now + (step === null ? 300 : CALM_MS); return; }
      if (now < changeAt) return;
      changeAt = 0;
      step = next;
      if (!step) { shown(false); return; }
      write(zone === 'continent' ? frontHint(step as FrontStepId, first, f.vein ?? 'Strand Iron', horseHint('ride'), f) : zone === 'frontier' ? HINTS[step as StepId] : valeHint(step as ValeStepId, state.classId ?? 'warrior', w.vein ?? undefined));
      animate(card, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-24px 0' }, { opacity: 1, translate: '0 0' }], 260);
    },
  };
}
