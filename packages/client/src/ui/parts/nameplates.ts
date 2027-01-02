import { AT_HOME, LAMPLIGHTER, AFFIXES, AURAS, CLASSES, ENEMIES, nodeAt, PEOPLE, VENDORS, type ClassId, type EnemyId, type MobAffix, type NodeId, type PersonId, type VendorId } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import { div, flagOf, numberOf, oneOf, placeOf, shownOf, styleOf, textOf } from '../dom.ts';
import { iconClass, shopIcon } from '../icons/index.ts';
import { hasCompany } from '../logic/contested.ts';
import { amount } from '../logic/format.ts';
import { affixOf, rankOf, temperOf } from '../logic/levels.ts';
import { markOf, servicesOf } from '../logic/quests.ts';
import { createThinning, plateFade, sortPlates, stackPlates, type PlateBox } from '../logic/plates.ts';
import { aggroCue } from '../logic/threat.ts';
import type { Tracking } from '../tracking.ts';
import type { Part, Ui } from '../ui.ts';
import { createEnemyCast, type EnemyCast } from './enemyCast.ts';
import { createGauge, type Gauge } from './gauge.ts';
import type { InterruptWatch } from './interrupt.ts';
import { createRating, type Rating } from './rating.ts';

/** Gap between the top of the head and the plate, in metres. */
const HEADROOM = 0.32;
/** Whoever one could fight is announced from further off than whoever one could talk to: that is what one looks for on the way. */
const FOE_NEAR_M = 36, FOE_FAR_M = 54;
/** Whoever only stands there is no news. */
const STILL_NEAR_M = 13, STILL_FAR_M = 17;
/** Whoever trades in the second world is to be found from across the camp: his sign, and a little closer his name and what he sells. */
const TRADE_NEAR_M = 55, TRADE_FAR_M = 75, TRADE_NAME_M = 30;
const trades = (e: ClientEntity): boolean => { const p = AT_HOME || e.kind !== 'npc' ? undefined : PEOPLE[e.meta.who as PersonId]; return p?.vendor !== undefined || p?.bank === true; };
const SPEECH_MS = 4200;
/** So many names of people, and of enemies nobody is fighting, can be told apart on a screen: with more of them only the nearest have one. */
const MOST_FRIENDS = 14, MOST_FOES = 18;
/** And so many of those who are after me: from the second dozen on only the nearest, or one sees names instead of enemies. */
const MOST_AFTER_ME = 12;
const FRIEND_NEAR_M = 22, FRIEND_FAR_M = 42;
/** Effects worth a mark over the head: they change what the enemy can do, or are mine to refresh. */
const MARKS = 3;

interface Plate extends PlateBox {
  el: HTMLElement;
  owner: number;
  /** Seconds since it was last looked at, and whether its speech was up then. */
  debt: number;
  speaking: boolean;
  seen: number;
  /** Displacement actually drawn; eases toward `lift` so stacks slide instead of snapping. */
  drawn: number;
  isSmall: boolean;
  place(x: number, y: number): void;
  alpha(v: string): void;
  name(t: string): void;
  rating: Rating;
  hpText(v: number): void;
  gauge: Gauge;
  cast: EnemyCast;
  kind(v: string): void;
  rank(v: string): void;
  aggro(v: string): void;
  target(v: boolean): void;
  hover(v: boolean): void;
  speaks(v: boolean): void;
  slim(v: boolean): void;
  /** In front of the boss: a bar without a name, seen through. */
  over(v: boolean): void;
  bare(v: boolean): void;
  mute(v: boolean): void;
  loot(v: boolean): void;
  /** ! or ? over a quest giver, a hand over something I can use. */
  sign(v: string): void;
  /** What somebody trades in, on a small board. */
  trade(v: string): void;
  said: string; sells: string;
  /** What they are, under the name. */
  title(v: string): void;
  /** This one counts for something I am doing. */
  want(v: boolean): void;
  /** What the dungeon master has changed about this enemy. */
  affix(v: MobAffix | null): void;
  marks: { el: HTMLElement; id: string; shown(v: boolean): void }[];
  speech: { el: HTMLElement; text(t: string): void; shown(v: boolean): void; until: number };
}

/** Plates whose name would end up behind what hangs from the top while a boss is there. Measured at the plate's foot, 40 px below its name. */
const BAR_Y = 268, BAR_X = 300;

/** Those whose name says nothing about them: only on whoever one stands before. */
const ANYBODY: ReadonlySet<string> = new Set(['Villager', 'Child', 'Town Guard', LAMPLIGHTER]);
/** `framed`: whoever has a bar of his own across the top, -1 for nobody. */
export function createNameplates(ui: Ui, interrupt: InterruptWatch, tracking: Tracking, framed: () => number, sight: (e: ClientEntity) => boolean = () => true): Part {
  const { state } = ui.g;
  const layer = div('plates', ui.layers.world);
  const free: Plate[] = [];
  const live = new Map<number, Plate>();
  const order: Plate[] = [];
  const at = { x: 0, y: 0, depth: 0 };
  /** With friends around, "it is after me" deserves a mark. Alone, everything is after me. */
  const company = flagOf(layer, 'has-company');
  let frame = 0;
  const friends = createThinning(MOST_FRIENDS, FRIEND_FAR_M), foes = createThinning(MOST_FOES, FOE_FAR_M), after = createThinning(MOST_AFTER_ME, FOE_FAR_M, 0.02);
  const inParty = (id: number): boolean => state.party?.members.some((m) => m.id === id) ?? false;

  const make = (): Plate => {
    const el = div('np', layer);
    const speechEl = div('np__speech', el);
    const row = div('np__row', el);
    div(`np__rank ${iconClass('gl', 'elite')}`, row);
    div(`np__mine ${iconClass('gl', 'target')}`, row);
    div(`np__loose ${iconClass('gl', 'loose')}`, row);
    const wantEl = div(`np__want ${iconClass('mk', 'goal')}`, row);
    wantEl.hidden = true;
    const affixEl = div('np__affix ic', row);
    affixEl.hidden = true;
    let affixed: MobAffix | null = null;
    const name = div('np__name', row);
    const marksEl = div('np__marks', row);
    const titleEl = div('np__title', el);
    titleEl.hidden = true;
    const titleText = textOf(titleEl), titleShown = shownOf(titleEl);
    const bar = div('np__bar', el);
    const gauge = createGauge('np__hp', bar);
    const hpText = div('np__num', gauge.el);
    const rating = createRating('np__level', bar);
    div('np__loot ic ic-gl-loot', el);
    const sign = div('np__sign ic', el);
    let signed = '';
    const board = div(`np__trade ${AT_HOME ? '' : 'is-large'}`, el), wares = div('ic', board), coins = div(`np__buys ${iconClass('sv', 'trade')}`, board), buys = shownOf(coins), boardShown = shownOf(board);
    boardShown(false); buys(false);
    let traded = '';
    const cast = createEnemyCast(el, 'ec--plate');
    const p: Plate = {
      el, owner: -1, seen: 0, debt: 0, speaking: false, drawn: 0, said: '', sells: '', isSmall: false, x: 0, y: 0, w: 0, h: 0, foot: 0, pinned: false, lift: 0,
      place: placeOf(el), alpha: styleOf(el, 'opacity'),
      name: textOf(name), rating, hpText: numberOf(hpText, amount), gauge, cast,
      kind: oneOf(el, 'np--'), rank: oneOf(el, 'rank-'), aggro: oneOf(el, 'aggro-'),
      target: flagOf(el, 'is-target'), hover: flagOf(el, 'is-hover'), speaks: flagOf(el, 'is-speaking'), slim: flagOf(el, 'is-slim'), over: flagOf(el, 'is-over'), bare: flagOf(el, 'is-bare'), mute: flagOf(el, 'is-mute'), loot: flagOf(el, 'is-loot'),
      sign(v) { if (v === signed) return; signed = v; sign.className = v ? `np__sign is-${v} ${iconClass('mk', v)}` : 'np__sign ic'; },
      trade(v) { if (v === traded) return; traded = v; boardShown(v !== ''); if (v) wares.className = v in VENDORS ? shopIcon(v as VendorId) : iconClass('sv', v); /* A bag of coins on every sign: here one can sell. */ buys(!AT_HOME && v in VENDORS); },
      title(v) { titleText(v); titleShown(v !== ''); },
      want: shownOf(wantEl),
      affix(v) { if (v === affixed) return; affixed = v; affixEl.hidden = v === null; if (v) affixEl.className = `np__affix ${iconClass('au', AFFIXES[v].aura)}`; },
      marks: Array.from({ length: MARKS }, () => { const m = div('np__mark ic', marksEl); m.hidden = true; return { el: m, id: '', shown: shownOf(m) }; }),
      speech: { el: speechEl, text: textOf(speechEl), shown: shownOf(speechEl), until: 0 },
    };
    p.speech.shown(false);
    return p;
  };

  const take = (e: ClientEntity): Plate => {
    const p = free.pop() ?? make();
    p.owner = e.id;
    p.drawn = p.debt = 0;
    p.said = p.sells = '';
    p.speech.until = 0; p.speech.shown(false);
    p.gauge.snap(e.maxHp > 0 ? e.hp / e.maxHp : 0);
    p.el.style.setProperty('--class', e.kind === 'player' ? CLASSES[e.def as ClassId]?.color ?? '#ecdcb4' : '');
    p.el.hidden = false;
    live.set(e.id, p);
    order.push(p);
    return p;
  };
  const drop = (id: number, p: Plate) => {
    p.el.hidden = true;
    p.owner = -1;
    live.delete(id);
    order.splice(order.indexOf(p), 1);
    free.push(p);
  };

  ui.on('say', (ev) => {
    const p = live.get(ev.id);
    if (!p) return;
    p.speech.text(ev.text);
    p.speech.until = performance.now() + SPEECH_MS;
  });

  const marks = (p: Plate, e: ClientEntity) => {
    let n = 0;
    const mine = state.me!.id;
    for (let i = 0; i < e.auras.length && n < MARKS; i++) {
      const a = e.auras[i]!, def = AURAS[a.id];
      if (!def || def.innate || !(def.stun || def.speedMult !== undefined || def.damageDoneMult !== undefined || a.src === mine)) continue;
      const m = p.marks[n++]!;
      if (m.id !== a.id) { m.id = a.id; m.el.className = `np__mark ${iconClass('au', a.id)}`; }
      m.shown(true);
    }
    for (let i = n; i < MARKS; i++) p.marks[i]!.shown(false);
  };

  /** Everything about the look of one plate. Returns its size through p.w/p.h. */
  const dress = (p: Plate, e: ClientEntity, dt: number, srv: number, now: number, dist: number, over: boolean) => {
    const me = state.me!;
    const dead = e.state === 'dead';
    const isTarget = state.targetId === e.id, isHover = state.hoverId === e.id;
    const fighting = e.state === 'combat';
    const casting = !dead && e.cast !== null && srv < e.cast.end;
    p.kind(dead ? 'dead' : e.hostile ? temperOf(e, me.level) : e.kind === 'player' ? 'ally' : 'npc');
    p.rank(e.kind === 'enemy' ? rankOf(e) : 'normal');
    p.name(e.name);
    p.affix(dead || e.kind !== 'enemy' ? null : affixOf(e));
    p.target(isTarget);
    p.hover(isHover);
    p.loot(dead && e.lootable);
    // A resting enemy across the field is scenery: name and a thin bar are enough.
    const calm = !isTarget && !isHover && !casting;
    const slim = calm && (over || !fighting && e.hp >= e.maxHp && dist > 9);
    p.over(calm && over);
    // In a throng a full bar says nothing.
    const meek = e.kind === 'enemy' && !e.hostile, bare = meek || e.kind === 'npc' || e.kind === 'object' || dead || (friends.crowded && e.kind === 'player' && !isTarget && !isHover && e.hp >= e.maxHp && !casting && !inParty(e.id));
    p.slim(slim);
    p.bare(bare);
    p.isSmall = slim || bare;
    if (e.hostile) p.rating.against(e.level, me.level);
    p.rating.level(e.level);
    p.aggro(e.hostile && e.kind === 'enemy' && !dead ? aggroCue(fighting && e.target !== null, e.target === me.id, state.classId === 'warrior') : 'idle');
    p.gauge.update(e.maxHp > 0 ? e.hp / e.maxHp : 0, dt);
    if (isTarget) p.hpText(e.hp);
    p.cast.update(dead ? null : e.cast, srv, isTarget ? interrupt.key : '', interrupt.far);
    marks(p, e);
    const sign = dead ? '' : signOf(e), who = e.kind === 'npc' ? PEOPLE[e.meta.who as PersonId] : undefined;
    p.sign(sign);
    p.trade(who && !sign ? tradeOf(p, e) : '');
    p.want(!dead && e.hostile && tracking.wants(e));
    // Names of bystanders would bury a town; the ones worth talking to are marked.
    // And whoever is nobody's enemy need not say who he is.
    const mute = meek && !dead && !isTarget && !isHover || e.kind === 'npc' && !isTarget && !isHover && (e.def === 'elder' ? dist > 26 : who ? dist > (trades(e) ? TRADE_NAME_M : 15) : e.meta.use === 'talk' || ANYBODY.has(e.name) ? e.id !== state.interactId : dist > 24) || e.kind === 'object' && dist > 14;
    p.mute(mute);
    if (!who && typeof e.meta.find === 'string') p.title(!mute && typeof e.meta.title === 'string' ? e.meta.title : ''); else p.title(who && !mute && !dead ? (typeof e.meta.title === 'string' ? e.meta.title : who.title) : '');
    // Whoever is saying something stays right above his own head; the others make way for him.
    const speaks = p.speech.until > now;
    p.speech.shown(speaks);
    p.speaks(speaks);
    p.pinned = isTarget || speaks;
    const big = e.kind === 'enemy' ? rankOf(e) : 'normal';
    const small = p.isSmall;
    p.w = isTarget ? 182 : small ? 118 : big === 'normal' ? 142 : 166;
    p.foot = small ? 6 : p.cast.visible ? (isTarget ? -10 : -4) : 20;
    p.h = (isTarget ? 63 : small ? 38 : 51) - (small ? 0 : p.foot);
  };

  /** A merchant's own sign where there is one; otherwise a sign for what they do. Worked out anew only when the server says something else. */
  const tradeOf = (p: Plate, e: ClientEntity): string => {
    const said = typeof e.meta.services === 'string' ? e.meta.services : '';
    if (said !== p.said) {
      const first = servicesOf(e.meta)[0] ?? '';
      p.said = said;
      p.sells = first === 'trade' || first === 'rest' ? PEOPLE[e.meta.who as PersonId]?.vendor ?? first : first;
    }
    return p.sells;
  };

  /** Elders whose quests I am on. Refreshed with the log: asking where everybody stands every frame would be waste. */
  let busyAt = new Set<NodeId>();
  const seeQuests = () => { busyAt = new Set(state.quests.log.map((q) => q.def.giver)); };
  seeQuests();
  ui.on('local:quests', seeQuests);
  const signOf = (e: ClientEntity): string => {
    // Behind the lines: he runs for help.
    if (e.kind === 'enemy') { for (const r of state.deep.runs) if (r.id === e.id && e.state !== 'dead') return 'runner'; return ''; }
    if (e.kind !== 'npc' && e.kind !== 'object') return '';
    const at = e.def === 'elder' && busyAt.size > 0 ? nodeAt(e.x, e.z) : null;
    return markOf(e, state.quests.carrying !== null, at !== null && busyAt.has(at));
  };

  const wanted = (e: ClientEntity): boolean => {
    if (e.isSelf || e.id === framed()) return false;
    if (e.kind === 'object') return signOf(e) !== '';
    return e.state !== 'dead' || e.lootable;
  };

  /** Where on the screen the framed boss stands. Everybody wants to see him, and everybody stands before him. */
  const bulk = { l: 0, r: 0, t: 0, b: 0 };
  const findBoss = () => {
    bulk.l = bulk.r = 0;
    const b = state.entities.get(framed());
    if (!b || b.state === 'dead') return;
    const tall = b.view?.height ?? 5;
    if (!ui.g.project(b.x, b.y + tall, b.z, at)) return;
    const top = at.y / ui.scale;
    if (!ui.g.project(b.x, b.y, b.z, at)) return;
    const x = at.x / ui.scale, feet = at.y / ui.scale, half = (feet - top) * 0.55;
    bulk.l = x - half; bulk.r = x + half; bulk.t = top; bulk.b = feet;
  };

  return {
    update(dt, now, srv) {
      const me = state.me;
      frame++;
      if (me) {
        company(hasCompany(state));
        findBoss();
        friends.begin(); foes.begin(); after.begin();
        for (const e of state.entities.values()) {
          if (!wanted(e)) continue;
          const dist = Math.hypot(e.x - me.x, e.z - me.z);
          const isTarget = state.targetId === e.id;
          // Whoever is after me or mine, or whom I have in mind, is not thinned out, and not counted.
          const kept = isTarget || state.hoverId === e.id || (e.hostile ? e.target !== null && (e.target === me.id || inParty(e.target)) : inParty(e.id));
          if (!kept && e.state !== 'dead' && (e.hostile || e.kind === 'player')) (e.hostile ? foes : friends).count(dist);
          // Whoever is about to strike me keeps his name whatever comes; of the others who are after me or mine the nearest do.
          const many = kept && !isTarget && state.hoverId !== e.id && e.hostile && e.state !== 'dead' && !(e.cast !== null && e.cast.target === me.id);
          if (many) after.count(dist);
          // What I came for shows from across the town.
          const sign = signOf(e), fade = isTarget ? 1 : sign === 'runner' ? plateFade(dist, 95, 120) : kept && (e.hostile || e.kind === 'player') ? plateFade(dist, FOE_NEAR_M * (many ? after.share : 1), FOE_FAR_M * (many ? after.share : 1)) : trades(e) ? plateFade(dist, TRADE_NEAR_M, TRADE_FAR_M) : sign && sign !== 'bank' && sign !== 'hand' ? plateFade(dist, 45, 65) : e.hostile && e.state !== 'dead' ? (ENEMIES[e.def as EnemyId]?.still ? plateFade(dist, STILL_NEAR_M, STILL_FAR_M) : plateFade(dist, FOE_NEAR_M * foes.share, FOE_FAR_M * foes.share)) : e.kind === 'player' ? plateFade(dist, FRIEND_NEAR_M * friends.share, FRIEND_FAR_M * friends.share) : plateFade(dist);
          if (fade <= 0 || !sight(e)) continue;
          const dead = e.state === 'dead';
          if (!ui.g.project(e.x, e.y + (dead ? 0.9 : (e.view?.height ?? 1.9) + HEADROOM), e.z, at)) continue;
          const x = at.x / ui.scale, y = at.y / ui.scale;
          if (x < -90 || x > ui.w + 90 || y < -20 || y > ui.h + 60) continue;
          const known = live.get(e.id), p = known ?? take(e);
          p.seen = frame;
          // Where a plate is changes in every picture, what is on it hardly ever: whoever is not in the middle of something is looked at in every fourth.
          p.debt += dt;
          if (!known || isTarget || state.hoverId === e.id || e.state === 'combat' || e.cast || p.speech.until > now || p.speaking || (frame + e.id) % 4 === 0) {
            dress(p, e, p.debt, srv, now, dist, x > bulk.l && x < bulk.r && y > bulk.t && y < bulk.b || bulk.r > 0 && y < BAR_Y && Math.abs(x - ui.w / 2) < BAR_X);
            p.debt = 0; p.speaking = p.speech.until > now;
          }
          p.x = x;
          // A target whose head is above the screen edge keeps its plate in view.
          p.y = Math.max(y, isTarget ? 74 : 40);
          p.alpha((Math.round(fade * 20) / 20).toString());
        }
      }
      friends.end(dt); foes.end(dt); after.end(dt);
      for (const [id, p] of live) if (p.seen !== frame) drop(id, p);
      sortPlates(order);
      stackPlates(order);
      const k = 1 - Math.exp(-dt * 16);
      for (let i = 0; i < order.length; i++) {
        const p = order[i]!;
        p.drawn += (p.lift - p.drawn) * k;
        if (Math.abs(p.lift - p.drawn) < 0.4) p.drawn = p.lift;
        p.place(p.x, p.y - p.drawn);
      }
    },
  };
}
