import { GOODS, PEOPLE, TALES, armorBase, coinText, itemWorth, enderOf, goalOpen, isLastWord, isNext, type ClassId, type TaleDef, type TaleGoal } from '@frontier/shared';
import { CRAFT_NODES, nodesNear, billOf, cutsFor, isGrown, materialOf, nextToMake, patternOf, type Family } from '@frontier/shared/crafts';
import { COUNTER, COUNTERS, FRONT_PLAN, FRONT_TALES, OWN_CAMP, finePowerOf, frontMaterial } from '@frontier/shared/frontline';
import type { EnemyEntity } from '../../packages/server/src/sim/entities.ts';
import { canLoot, lootCorpse } from '../../packages/server/src/sim/combat/loot.ts';
import { canSkin, skin } from '../../packages/server/src/world/crafts/gather.ts';
import { craftAction } from '../../packages/server/src/world/crafts/make.ts';
import { pitchCamp } from '../../packages/server/src/world/frontline/wild/camp.ts';
import { interact } from '../../packages/server/src/world/interact.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { findTale, isReady } from '../../packages/server/src/world/vale/tales.ts';
import { canSee } from '../../packages/server/src/sim/combat/rules.ts';
import { taleAction, talkTo } from '../../packages/server/src/world/vale/talk.ts';
import { takeNode, type Errand } from './front.ts';
import { EVERYDAY, playGreedy } from './greedy.ts';

/** What no quest wants and no bench needs. */
const junk = (goods: Readonly<Record<string, number>>): number => Object.entries(goods).reduce((n, [id, k]) => n + (GOODS[id]!.kind === 'junk' ? GOODS[id]!.worth * k : 0), 0);

/**
 * The first evening of somebody new, alone and on foot, on the real Far Shore: he goes where the arrow goes, shoots goats, skins them, digs, makes a weapon and
 * two more things, stands by the lamp, climbs the hill, sleeps out, and goes for those who count us. When each page was handed in, how often he fell, and
 * what he wore in the end.
 *   WORLD=frontline npx tsx tests/bots/frontEvening.ts [warrior,mage,ranger] [seeds 1]        TRACE=1 step by step, START=7 from that page on, MOST=60 minutes, SEED=2 only that one
 */
const [classes = 'warrior,mage,ranger', seeds = '1'] = process.argv.slice(2);
installRealLand();
const PAGES = FRONT_TALES.filter((t) => t.page !== undefined).sort((x, y) => x.page! - y.page!), HOME = FRONT_PLAN.portal;
const READ_MS = (t: string): number => 1500 + t.split(/\s+/).length * 400;

// What has been dug up grows back by the clock on the wall, and here four hours go by in a minute: that clock has to go along.
const BEGAN = Date.now(); let gone = 0, runs = 0;
Date.now = () => BEGAN + runs * 86_400_000 + gone;

function evening(times: string[]): { errand(by: Errand): boolean; done(): boolean } {
  let busy = 0, over = false, prey: number | null = null, foot = 0, at = '', tries = 0, told = 0;
  return {
    done: () => over,
    errand({ a, lead, go, mark }) {
      const { p } = lead, { zone } = a, far = (o: { x: number; z: number }): number => Math.hypot(o.x - p.move.x, o.z - p.move.z), has = (id: string): boolean => p.tales.done.includes(id), c = p.classId, now = a.now; gone = now;
      if (now < busy) { lead.halt(); return true; }
      const stand = (): boolean => { lead.halt(); return Math.hypot(p.move.vx, p.move.vz) < 0.1 && !p.casting; }, wait = (ms: number): true => { busy = now + ms; return true; };
      // Whatever he has made he puts on.
      for (const i of p.inv.bag) if (i.made && !Object.values(p.inv.gear).some((g) => g && g.slot === i.slot && g.ilvl >= i.ilvl)) { lead.do({ t: 'equip', uid: i.uid } as never); return wait(600); }
      // What he has shot he looks through, and skins.
      const body = [...zone.enemies.values()].filter((e) => e.state === 'dead' && far(e.move) < 40 && (canLoot(e, p.id) || canSkin(e, p.id))).sort((x, y) => far(x.move) - far(y.move))[0];
      if (body) { if (far(body.move) > 2.2) { go(lead, body.move); return true; } if (!stand()) return true; if (canLoot(body, p.id)) { lootCorpse(zone, p, body.id); return wait(500); } skin(zone, p, body.id, now); return wait(500); }
      if (process.env.START && !p.tales.done.length) p.tales = { ...p.tales, done: PAGES.slice(0, Number(process.env.START) - 1).map((t) => t.id) };
      const page = PAGES.find((t) => !has(t.id)); if (!page) { over = true; return true; }
      const visit = (who: string): boolean => { const d = PEOPLE[who as keyof typeof PEOPLE]!; if (far(d) > 2.4) { go(lead, d); return true; } lead.halt(); return false; };
      const mine = findTale(p, page.id);
      if (!mine) { if (!isNext(page, has, 12, has)) return false; if (visit(page.giver)) return true; taleAction(zone, p, 'accept', page.id); if (findTale(p, page.id)) { mark(`${page.name}: yes`); return wait(READ_MS(page.text)); } return wait(1000); }
      if (isReady(mine)) { if (visit(enderOf(page, c))) return true; taleAction(zone, p, 'turnin', page.id); if (has(page.id)) { mark(`${page.name}: done, power ${finePowerOf(p.inv.gear)}`); times.push(''); return wait(READ_MS(page.done)); } return wait(1000); }
      const t = TALES[page.id] as TaleDef, i = t.goals.findIndex((g, k) => !isLastWord(g) && goalOpen(t, mine.parts, k)), g = t.goals[i] as TaleGoal;

      const hunt = (ok: (e: EnemyEntity) => boolean, where: { x: number; z: number } | undefined): boolean => {
        if (process.env.TRACE && now > told + 60_000) { told = now; console.log(`      hunts: arrow ${JSON.stringify(where)}, beasts within 120 m: ${[...zone.enemies.values()].filter((e) => far(e.move) < 120).map((e) => `${e.def.id}${e.mild ? ' mild' : ''} ${e.state} ${Math.round(far(e.move))}`).join(', ')}, ${JSON.stringify(lead.messages.filter((m) => m.t === 'notice').slice(-2))}`); }
        const at = [...zone.enemies.values()].filter((e) => e.state !== 'dead' && e.state !== 'evade' && ok(e) && far(e.move) < 70).sort((x, y) => far(x.move) - far(y.move))[0];
        if (!at) { if (where && far(where) > 8) go(lead, where); else lead.halt(); return true; }
        // Behind a wall or a stack of logs: round it, as anybody would.
        prey = at.id; if (far(at.move) > (c === 'warrior' ? 2.6 : 20) || (far(at.move) > 2.6 && !canSee(zone, p, at))) { go(lead, at.move); return true; }
        lead.halt(); lead.face(prey); playGreedy(a, lead, at, 1, EVERYDAY); return true;
      };
      const arrow = (): { x: number; z: number } | undefined => { const m = lead.messages.filter((q) => q.t === 'tales').at(-1); return m?.t === 'tales' ? m.log.find((o) => o.id === page.id)?.goals.find((o) => o.g === i) : undefined; };
      const dig = (id: string): boolean => {
        const to = arrow(), n = [...CRAFT_NODES, ...nodesNear('continent', p.move.x, p.move.z, 250).filter((q) => q.tree)].filter((q) => q.material.id === id && isGrown(p.crafts, q.id, Date.now()) && (!to || Math.hypot(q.x - to.x, q.z - to.z) < 6)).sort((x, y) => far(x) - far(y))[0]; if (process.env.TRACE && n && n.id !== at) { at = n.id; tries = 0; console.log(`      ${(now / 60000).toFixed(1)} for ${id}: ${n.id} ${Math.round(far(n))} m off, has ${p.inv.goods[id] ?? 0}`); } if (!n) { if (to && far(to) > 5) go(lead, to); else lead.halt(); return true; }
        if (far(n) > (n.tree ? n.tree.r + 0.95 : 1.7)) { go(lead, n); return true; }
        if (!stand()) return true; const e = [...zone.npcs.values()].find((q) => q.craft?.node?.id === n.id); if (e) interact(zone, p, e.id, now); if (process.env.TRACE && ++tries === 12) console.log(`      ${n.id}: ${e ? `there, ${far(e.move).toFixed(1)} m` : 'NOT THERE'}, ${JSON.stringify(lead.messages.filter((m) => m.t === 'notice').slice(-2))}`); return wait(500);
      };
      const goats = (): boolean => hunt((e) => e.mild, arrow() ?? { x: HOME.x + 260, z: HOME.z + 90 });
      const make = (pattern: string, family: Family): boolean => {
        const pat = patternOf(pattern)!, m = materialOf(frontMaterial(family, 0, 'f_strand').id)!, short = billOf(pat, m, p.inv.goods).find((l) => l.have < l.need);
        if (short) return short.family === 'hide' ? goats() : dig(frontMaterial(short.family, 0, 'f_strand').id);
        const bench = [...zone.npcs.values()].find((e) => e.craft?.station); if (!bench || far(bench.move) > 1.9) { go(lead, bench ? bench.move : PEOPLE['front:smith' as keyof typeof PEOPLE]!); return true; }
        if (!stand()) return true; craftAction(zone, p, { t: 'craft', do: 'make', npc: bench.id, pattern, of: m.id, cut: cutsFor(pat, c)[0]!.id } as never, now); return wait(6000);
      };
      switch (g.t) {
        case 'talk': { if (visit(g.who!)) return true; const e = [...zone.npcs.values()].find((o) => o.person?.id === g.who); if (e) talkTo(zone, p, e); return wait(READ_MS(g.says ?? '')); }
        case 'gather': return /iron|oak|flax/.test(g.of[0]!) ? dig(g.of[0]!) : goats();
        case 'explore': { const to = arrow(); if (to) go(lead, to); return true; }
        case 'kill': { const to = arrow(), these: readonly string[] = g.enemies; return hunt((e) => these.includes(e.def.id), to ?? COUNTERS[0]); }
        case 'war':
          if (g.act === 'watch') { if (far(g.at!) > 3) go(lead, { x: g.at!.x + 1.5, z: g.at!.z }); else lead.halt(); return true; }
          if (g.act === 'made') { const next = nextToMake(c, p.inv.gear, p.inv.bag, p.inv.goods, g.only)!; return make(next.pattern.id, next.pattern.bill[0]![0]); }
          if (g.act === 'did') { const to = arrow(); if (!to) { lead.halt(); return true; } if (far(to) > 4) { go(lead, to); return true; } if (!stand()) return true; pitchCamp(zone, p); foot++; if (process.env.TRACE && foot % 10 === 1) console.log(`      ${(now / 60000).toFixed(1)} camp at ${Math.round(p.move.x)},${Math.round(p.move.z)}: ${JSON.stringify(p.outbox.filter((m) => m.t === 'notice').slice(-1))} hides ${JSON.stringify(Object.entries(p.inv.goods).filter(([k]) => /hide|oak/.test(k)))}`); if (goalOpen(t, findTale(p, page.id)!.parts, i)) { busy = now + 1500; go(lead, { x: p.move.x + 14 * Math.sin(foot), z: p.move.z + 14 * Math.cos(foot) }); } return true; }
          return true;
        default: return true;
      }
    },
  };
}
for (const cls of classes.split(',')) for (let seed = Number(process.env.SEED ?? 1); seed <= Number(process.env.SEED ?? seeds); seed++) {
  runs++; gone = 0; const times: string[] = [], e = evening(times), t = takeNode('1', { classes: [cls as ClassId], horns: 0 }, seed, { trace: !!process.env.TRACE, longestMin: Number(process.env.MOST ?? 240), ...e, every: Number(process.env.EVERY ?? 30_000) }), p = t.arena.players[0]!.p;
  console.log(`${cls} seed ${seed}: ${e.done() ? 'all nine' : `stuck at "${PAGES[times.length]?.name}"`} after ${t.minutes.toFixed(1)} min, ${t.deaths} deaths, power ${finePowerOf(p.inv.gear)}, ${coinText(p.inv.coins)} in the purse and ${coinText([...p.inv.bag].reduce((n, i) => n + itemWorth(i), 0) + junk(p.inv.goods))} to sell, lowest ${Math.round(t.lowest * 100)}%\n   ${t.marks.join('\n   ')}`);
}
