import { ENEMIES, PEOPLE, meantFor, trueX, type PersonId } from '@frontier/shared';
import { FRONT_PLAN, NEAR_LANDS, frontNow, isGone, HALLS, HAUNTS, PLACES, PLACE_SIZE, FOR_SO_MANY, EXITS, greatId, lifeNow, nodeOf, picketName, placeOf, siegeSpot, theDelves, troubleBoard, troubleSpot, type NodeDef } from '@frontier/shared/frontline';
import type { ClientState, FrontView } from '../../contracts.ts';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { drawNode } from '../frontline/map.ts';
import { outposts } from '../../game/outpostGround.ts';
import { bandSigns, gatherSigns, postSigns, tiesOf } from '../frontline/post.ts';
import { boardNow } from '../frontline/halls.ts';
import { BENCH_ICON, BENCH_LINE, benchesNow } from '../frontline/benches.ts';
import { convoyAt, convoyLine, convoyName, isOurs, picketBoard } from '../frontline/words.ts';
import { markClass, peopleOnMap, tradersAt, worthAMark } from '../logic/people.ts';
import type { Ui } from '../ui.ts';
import { glyph } from './glyphs.ts';
import type { Sign } from './marks.ts';
import { EXIT_TO } from './words.ts';

/** What stands on the map of the zone, out of what the game knows: each list one kind of sign, with the step from which on it is there. */
type Look = (x: number, z: number) => void;
const SIZE: Readonly<Record<ReturnType<typeof placeOf> | 'portal', number>> = { portal: 31, town: 33, warcamp: 30, village: 26, works: 25, post: 23 }, RANK = { portal: 90, town: 95, warcamp: 85, village: 80, works: 70, post: 65 } as const;
export const kindOf = (d: NodeDef): keyof typeof SIZE => (d.ring === 0 ? 'portal' : placeOf(d));
const said = (title: string, line: string, more = '') => (card: HTMLElement): void => { div('atlas__cardhead', card, title); if (line) div('atlas__cardline', card, line); if (more) div('atlas__cardline is-dim', card, more); };
export const whoseLook = (f: FrontView | null, d: NodeDef): string => { const n = f?.nodes.get(d.id); return !n ? 'is-theirs' : n.fight ? 'is-hot' : n.phase === 'staging' ? 'is-ours is-young' : isOurs(n) ? 'is-ours' : 'is-theirs'; };

/** So many have left there to hunt us behind their line: as long as they are away the place is weaker. Small parties nobody counts. */
const awayFrom = (state: ClientState, id: NodeDef['id']): number => state.deep.hunts.reduce((n, h) => n + ((h.kind === 'column' || h.kind === 'army') && h.from.includes(id) ? h.men : 0), 0);
const HUNTS = { patrol: 'Vhar patrol', hunters: 'Vhar hunting party', column: 'Vhar column', army: 'Vhar army' } as const;
export function placeSigns(ui: Ui, f: FrontView, look: Look): Sign[] {
  return FRONT_PLAN.nodes.map((d): Sign => {
    const away = awayFrom(ui.g.state, d.id);
    const n = f.nodes.get(d.id), kind = kindOf(d);
    const sub = !n ? '' : n.fight ? 'Under attack' : n.phase === 'staging' ? 'Waiting for wagons' : n.phase === 'enemy' && n.cap === 'out' ? 'Captain has appeared' : n.phase === 'enemy' && n.street?.won ? `${n.street.won} of 3 streets taken` : outposts.shut(d.id) ? 'Cut off' : n.siege && n.siege.built >= 1 ? 'Besieged' : away ? `${away} men away` : '';
    return { key: d.id, x: d.x, z: d.z, look: `is-place ${kind === 'town' ? 'is-town' : ''} ${whoseLook(f, d)}`, svg: glyph(kind), size: SIZE[kind], from: 0, name: d.name, ...(sub ? { sub } : {}), rank: RANK[kind], must: true, go: () => { look(d.x, d.z); }, ...(whoseLook(f, d) === 'is-theirs' ? { ties: () => tiesOf(d) } : {}),
      tip(card) { const title = div('atlas__cardhead', card), band = div('', card), blurb = div('atlas__cardline is-dim', card), list = div('atlas__cardlist', card); drawNode(ui, d.id, title, band, blurb, list); band.className = `atlas__cardband ${whoseLook(ui.g.state.front, d)}`; } };
  });
}
export const exitSigns = (): Sign[] => EXITS.map((e): Sign => { const to = EXIT_TO[e.id]!; return { key: e.id, x: e.x, z: e.z, look: 'is-out', svg: glyph('out', (-e.yaw * 180) / Math.PI), size: 22, from: 0, name: to.zone, rank: 75, must: true, side: to.side, tip: said(to.zone, `${to.road} leads there. ${NEAR_LANDS.some((n) => n.exit === e.id) ? 'The gate is open.' : 'The gate is closed for now.'}`) }; });
/** Whoever has something for me. From afar one sign to a place, close by everybody's own. */
export function peopleSigns(state: ClientState, met: ReadonlySet<PersonId>, /** Where the quest I follow leads: there its own sign says enough. */ aim: { x: number; z: number } | null): Sign[] {
  const all = peopleOnMap({ seen: state.seen, met, tales: state.tales, level: state.me?.level ?? 1, classId: state.classId ?? 'warrior' }, 'continent').filter(worthAMark), out: Sign[] = [], best = new Map<string, { mark: 'ready' | 'offer'; who: string[]; d: NodeDef }>();
  for (const p of all) {
    const q = PEOPLE[p.id], urgent = p.mark === 'ready' || p.mark === 'offer', x = trueX(q.x), [fam, id] = markClass(p);
    out.push({ key: p.id, x, z: q.z, look: urgent ? 'is-asks' : 'is-trade', icon: iconClass(fam, id), size: urgent ? 20 : 18, from: 2, shy: true, rank: p.mark === 'ready' ? 3 : urgent ? 2 : 1, ...(urgent ? {} : { name: q.title, named: 2 as const }), tip: said(q.name, p.mark === 'ready' ? 'Your quest is complete.' : p.mark === 'offer' ? 'Has a quest for you.' : q.title, q.vendor ? 'Buys everything you don\'t need.' : q.bank ? 'Keeps your things safe.' : '') });
    if (!urgent) continue;
    const d = FRONT_PLAN.nodes.reduce((a, b) => (Math.hypot(b.x - x, b.z - q.z) < Math.hypot(a.x - x, a.z - q.z) ? b : a)), had = best.get(d.id), mark = p.mark as 'ready' | 'offer'; if (!had) best.set(d.id, { mark, who: [q.name], d }); else { had.who.push(q.name); if (mark === 'ready') had.mark = mark; }
  }
  out.sort((a, b) => (b.rank ?? 0) - (a.rank ?? 0));
  // And one bag of coins at every place where somebody trades: that is where one can sell. Close by stand the signs of everybody there.
  for (const d of FRONT_PLAN.nodes) { const who = tradersAt(d.id); if (!who.length) continue; const r = SIZE[kindOf(d)] / 2; out.push({ key: `shops ${d.id}`, x: d.x, z: d.z, dx: r + 2, dy: -r - 1, look: 'is-trade', icon: iconClass('sv', 'trade'), size: 18, from: 0, tip: said('Vendors', [...new Set(who.map((q) => q.title))].join(', '), `At ${d.name}`) }); }
  for (const [id, b] of best) { if (aim && Math.hypot(aim.x - b.d.x, aim.z - b.d.z) < b.d.r) continue; const r = SIZE[kindOf(b.d)] / 2; out.push({ key: `at ${id}`, x: b.d.x, z: b.d.z, dx: -r - 1, dy: -r - 1, look: 'is-asks', icon: iconClass('mk', b.mark), size: 19, from: 0, to: 1, tip: said(b.mark === 'ready' ? 'Quest complete' : 'Quests', b.who.slice(0, 4).join(', '), `At ${b.d.name}`) }); }
  return out;
}
export function roadSigns(f: FrontView, now: number): Sign[] {
  return [...gatherSigns(now), ...bandSigns(now), ...f.convoys.map((c): Sign => { const p = convoyAt(f, c, now); return { key: `c${c.id}`, x: p.x, z: p.z, look: `is-moving ${c.ours ? 'is-ours' : 'is-theirs'} ${c.beset ? 'is-hot' : ''}`, svg: glyph(c.ours ? 'wagon' : 'march'), size: 19, from: c.hostile || c.beset ? 0 : 1, tip: said(convoyName(c), `${convoyLine(f, c, now)}.`) }; })];
}
export function outpostSigns(f: FrontView): Sign[] {
  const out = FRONT_PLAN.pickets.flatMap((d): Sign[] => { const p = f.pickets.get(d.id); if (!p || p.by === 'line') return []; const name = picketName(FRONT_PLAN, d.id); return [{ key: d.id, x: d.x, z: d.z, look: `is-picket ${p.hold !== undefined ? 'is-hot' : p.by === 'ours' ? 'is-ours' : p.by === 'them' ? 'is-theirs' : 'is-none'}`, svg: glyph('picket'), size: 14, from: p.hold !== undefined ? 1 : 2, tip: said(name[0]!.toUpperCase() + name.slice(1), `${picketBoard(p).line}.`) }]; });
  out.push(...postSigns(performance.now()));
  for (const n of f.nodes.values()) { const at = n.siege ? siegeSpot(FRONT_PLAN, n.id, n.siege.from) : null; if (at) out.push({ key: `siege ${n.id}`, x: at.x, z: at.z, look: 'is-ours', svg: glyph('siege'), size: 19, from: 1, tip: said('Siege camp', `Before ${nodeOf(FRONT_PLAN, n.id).name}.`) }); }
  return out;
}
/** What does not belong to the war: grounds full of enemies, dungeons, caves, my own camp. */
export function wildSigns(ui: Ui): Sign[] {
  const { state } = ui.g, now = performance.now();
  return [
    ...HAUNTS.filter((q) => !isGone(frontNow(), q.id)).map((q): Sign => ({ key: q.id, x: q.x, z: q.z, look: 'is-foes', svg: glyph('fight'), size: 17, from: 1, name: q.name, named: 1, rank: 40, tip: said(q.name, q.blurb, `Power ${q.power}`) })),
    ...HALLS.map((q): Sign => { const w = state.halls.list.find((o) => o.id === q.id), b = w && boardNow(state.halls, w, now); return { key: q.id, x: q.at.x, z: q.at.z, look: 'is-hall', svg: glyph('hall'), size: 21, from: 1, name: q.name, named: 1, rank: 50, tip: said(q.name, b ? `${b.line}.` : 'A dungeon.', w ? meantFor(q.lives[lifeNow(w)]) : '') }; }),
    ...theDelves().map((q, i): Sign => ({ key: `cave ${i}`, x: q.plan.mouths[0]!.x, z: q.plan.mouths[0]!.z, look: 'is-cave', svg: glyph('cave'), size: 17, from: 2, name: q.kind.name, named: 2, rank: 30, tip: said(q.kind.name, `Cave ${FOR_SO_MANY[q.people]}.`) })),
    // From afar as well, beside the camp at the portal: that is where somebody new looks for it.
    ...FRONT_PLAN.nodes.filter((d) => d.ring === 0).map((d): Sign => ({ key: `bench of ${d.id}`, x: d.x, z: d.z, dx: SIZE.portal / 2 + 11, dy: 7, look: 'is-bench', icon: BENCH_ICON, size: 21, from: 0, to: 0, tip: said('Crafting Bench', BENCH_LINE, `At ${d.name}`) })),
    ...benchesNow(state).map((b): Sign => ({ key: `bench ${Math.round(b.x)} ${Math.round(b.z)}`, x: b.x, z: b.z, look: 'is-bench', icon: BENCH_ICON, size: 24, from: 1, name: b.name, named: 2, rank: 60, tip: said(b.name, BENCH_LINE) })),
    ...(state.ownCamp ? [{ key: 'camp', x: state.ownCamp.x, z: state.ownCamp.z, look: 'is-mine', svg: glyph('camp'), size: 19, from: 1, name: 'Your camp', rank: 45 } satisfies Sign] : []),
  ];
}
/** What is going on: the great beasts, and trouble behind the lines. */
export function newsSigns(state: ClientState): Sign[] {
  const me = state.me;
  return [
    ...state.deep.hunts.filter((h) => h.kind === 'column' || h.kind === 'army' || (me !== null && Math.hypot(h.x - me.x, h.z - me.z) < 400)).map((h): Sign => ({ key: `hunt ${h.id}`, x: h.x, z: h.z, look: `is-moving is-theirs ${h.home ? '' : 'is-hot'}`, svg: glyph('march'), size: h.kind === 'army' ? 25 : 19, from: 0, tip: said(HUNTS[h.kind], h.home ? `${h.men} men, on the way back to ${nodeOf(FRONT_PLAN, h.from[0]!).name}.` : `${h.men} men from ${nodeOf(FRONT_PLAN, h.from[0]!).name}, hunting our people behind the lines.`) })),
    ...state.great.flatMap((q): Sign[] => { const d = ENEMIES[greatId({ id: q.id }) as keyof typeof ENEMIES]; return [{ key: `great ${q.id}`, x: q.x, z: q.z, look: 'is-moving is-boss', svg: glyph('boss'), size: 25, from: 0, tip: said(d?.name ?? 'World boss', 'World boss for 5 to 10 players.', q.hp < 1 ? `${Math.round(q.hp * 100)}% health left` : '') }]; }),
    ...state.trouble.map((t): Sign => { const p = troubleSpot(FRONT_PLAN, t), b = troubleBoard(t); return { key: `t${t.id}`, x: p.x, z: p.z, look: `is-threat ${t.stage > 0 ? 'is-hot' : ''}`, svg: glyph('threat'), size: 21, from: 0, name: b.name, named: 1, rank: 55, tip: said(b.name, b.line, `Near ${nodeOf(FRONT_PLAN, t.node).name}`) }; }),
  ];
}
export const sizeWord = (d: NodeDef): string => `${PLACES[placeOf(d)].word}, ${PLACE_SIZE[placeOf(d)].people} players`;
