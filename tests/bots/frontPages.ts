import { PEOPLE, TALES, enderOf, goalOpen, isLastWord, isNext, type ClassId, type TaleDef } from '@frontier/shared';
import { cutsFor, patternOf } from '@frontier/shared/crafts';
import { FRONT_TALES, homeOfPerson, pointsOf } from '@frontier/shared/frontline';
import { interact } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { craftAction } from '../../packages/server/src/world/crafts/make.ts';
import { findTale, isReady } from '../../packages/server/src/world/vale/tales.ts';
import { taleAction, talkTo } from '../../packages/server/src/world/vale/talk.ts';
import { takeNode, type Errand } from './front.ts';

/**
 * Somebody new, alone, from the portal to the last of the captain's orders, on the real Far Shore: he goes where the arrow goes, talks, picks up iron
 * and oak, makes a ring, and fights for it all (front.ts). Says when each page was handed in. On foot: he never mounts.
 *   WORLD=frontline npx tsx tests/bots/frontPages.ts [classes warrior,mage,ranger; warrior+mage+ranger: together] [seeds 1] [node 1]      TRACE=1 tells it step by step, HORNS=0 without the war horn
 */
const [classes = 'warrior,mage,ranger', seeds = '1', node = '1'] = process.argv.slice(2);
installRealLand();
/** The captain's orders, or for any other node what leads there: sent, camps, captain, wagons (tales/chain.ts). */
const PAGES = node === '1' ? FRONT_TALES.filter((t) => t.page !== undefined).sort((x, y) => x.page! - y.page!) : ['go', 'camps', 'captain', 'wagon'].flatMap((step) => FRONT_TALES.find((t) => t.id === `tale:shore:${step}_${node}`) ?? []);
/** What a careful reader takes over what is said to him: two and a half words a second, and a moment to find the button. */
const READ_MS = (t: string): number => 1500 + t.split(/\s+/).length * 400;

function errands(times: string[]): { errand(by: Errand): boolean; done(): boolean } {
  let busy = 0, did = 0, over = false;
  return {
    done: () => over,
    errand({ a, f, lead, go, byRoad, mark }) {
      const { p } = lead, { zone } = a, far = (o: { x: number; z: number }): number => Math.hypot(o.x - p.move.x, o.z - p.move.z), has = (id: string): boolean => p.tales.done.includes(id);
      if (a.now < busy) { lead.halt(); return true; }
      if (node !== '1' && !has('tale:shore:felling')) p.tales = { ...p.tales, done: ['tale:shore:felling'] };
      const page = PAGES.find((t) => !has(t.id));
      if (!page) { over = true; return true; }
      const mine = findTale(p, page.id), c = p.classId;
      /** To somebody, by road if it is far; true while still on the way. */
      const visit = (who: string): boolean => {
        const d = PEOPLE[who as keyof typeof PEOPLE]!;
        if (far(d) > 200 && byRoad(lead, homeOfPerson(who)!, 215)) return true;
        if (far(d) > 2.4) { go(lead, d); return true; }
        lead.halt(); return false;
      };
      const say = (text: string): void => { busy = a.now + READ_MS(text); };
      if (!mine) {
        if (!isNext(page, has, 12, has)) return false;
        if (visit(page.giver)) return true;
        taleAction(zone, p, 'accept', page.id); if (findTale(p, page.id)) { mark(`${page.name}: yes`); say(page.text); } else busy = a.now + 1000;
        return true;
      }
      if (isReady(mine)) {
        if (visit(enderOf(page, c))) return true;
        taleAction(zone, p, 'turnin', page.id); if (has(page.id)) { mark(`${page.name}: done`); times.push(((a.now - did) / 60_000).toFixed(1)); say(page.done); } else busy = a.now + 1000;
        return true;
      }
      const t = TALES[page.id] as TaleDef, i = t.goals.findIndex((g, k) => !isLastWord(g) && goalOpen(t, mine.parts, k)), g = t.goals[i]!;
      if (g.t === 'talk') { if (visit(g.who!)) return true; const e = [...zone.npcs.values()].find((o) => o.person?.id === g.who); if (e) talkTo(zone, p, e); say(g.says ?? ''); return true; }
      if (g.t === 'gather') {
        const at = [...zone.npcs.values()].filter((e) => e.craft?.node && g.of.includes(e.craft.node.material.id) && (p.crafts.taken?.[e.craft.node.id] ?? 0) === 0).sort((x, y) => far(x.move) - far(y.move))[0], arrow = lead.messages.filter((m) => m.t === 'tales').at(-1), to = arrow?.t === 'tales' ? arrow.log.find((o) => o.id === page.id)?.goals.find((o) => o.g === i) : undefined, spot = to ?? (at && at.move);
        if (!spot) { lead.halt(); return true; }
        if (far(spot) > 1.9) { go(lead, spot); return true; }
        lead.halt(); const e = [...zone.npcs.values()].filter((o) => o.craft?.node && g.of.includes(o.craft.node.material.id)).sort((x, y) => far(x.move) - far(y.move))[0]; if (e && !p.casting && Math.hypot(p.move.vx, p.move.vz) < 0.1) { interact(zone, p, e.id, a.now); busy = a.now + 600; }
        return true;
      }
      if (g.t === 'war' && g.act === 'made') {
        const bench = [...zone.npcs.values()].find((e) => e.craft?.station), pat = patternOf('smith:ring')!;
        if (!bench || far(bench.move) > 1.8) { go(lead, bench ? bench.move : PEOPLE[t.giver]); return true; }
        lead.halt(); if (!p.casting && Math.hypot(p.move.vx, p.move.vz) < 0.1) { craftAction(zone, p, { t: 'craft', do: 'make', npc: bench.id, pattern: pat.id, of: 'strand_iron', cut: cutsFor(pat, c)[0]!.id }, a.now); busy = a.now + 6000; }
        return true;
      }
      void f;
      return false;
    },
  };
}
for (const cls of classes.split(',')) for (let seed = 1; seed <= Number(seeds); seed++) {
  const times: string[] = [], e = errands(times), t = takeNode(node, { classes: cls.split('+') as ClassId[], ...(process.env.HORNS ? { horns: Number(process.env.HORNS) } : {}) }, seed, { trace: !!process.env.TRACE, longestMin: 90, ...e, every: Number(process.env.EVERY ?? 15_000) });
  console.log(`${cls} seed ${seed}: ${e.done() ? `all ${PAGES.length}` : `stuck at "${PAGES[times.length]?.name}"`} after ${t.minutes.toFixed(1)} min, ${t.deaths} deaths, ${pointsOf(t.arena.players[0]!.p.front!.did)} points, ${t.arena.players[0]!.p.front!.learned?.length ?? 0} learned, lowest ${Math.round(t.lowest * 100)}%\n   ${t.marks.join(' | ')}`);
}
