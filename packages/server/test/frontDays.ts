import { WAR, deed, advance, depthOf, eatsAt, forceAt, fullAt, heldBy, idsOf, isOurs, isWon, landOf, lastsAt, linksOf, newWar, nodeOf, paceAt, picketsOn, placeSize, roll, streetsOf, total, whyInside, whyNotCamp, whyNotMan, whyNotPlant, whyNotStorm, yardFor, homeFor, type Around, type Deed, type FrontPlan, type News, type NodeId, type War } from '@frontier/shared/frontline';

/**
 * Weeks of the war by its rules alone: so many regulars, two hours an evening each. What a pair of hands gets done stands in RATES and nowhere else; none of it is
 * measured with people. Bots alone need 14 to 17 seconds for a man (29 December, tests/bots/frontSolo.ts, the numbers of then); people are slower, and with the
 * power of now (gear) whoever goes there in crude things is slower still, so it is taken as nearly double.
 */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN;
export const RATES = {
  /** How long one is on, and from when to when they come in. */ evening: 2 * HOUR, from: 19 * HOUR, spread: HOUR,
  /** Of that so much goes to his own things: gear, talk, a cave, somebody at the door. */ own: 0.2,
  /** One man of theirs takes one of us so long, together with others; alone or in twos and threes it takes longer, and one falls oftener. */ man: 26 * S, few: 1.6,
  /** Of the time at a fight so much is fighting; the rest is looking for the next ones, sitting down, falling, coming back. */ fights: 0.6,
  /** A good in the stores: four pieces of what lies about (gear/lend.ts), found, cut and carried there. */ good: 75 * S,
  /** Metres in a second, with everything that is in the way. */ walk: 5,
  /** They go about in bands of so many. */ band: 5,
} as const;
type Job = { k: 'fight'; at: string } | { k: 'goods' } | { k: 'camp'; node: NodeId } | { k: 'wear'; node: NodeId } | { k: 'picket'; id: string; hold: boolean } | { k: 'hands'; node: NodeId } | { k: 'walk'; convoy: number };
interface Band { n: number; from: number; to: number; x: number; z: number; job: Job | null; there: number; until: number; part: number; bag: number }
export interface Days { /** Places of the land that are ours at the end of each evening. */ ours: number[]; wonOn: number | null; taken: number; lost: number; firstOn: number | null; news: (News & { at: number })[]; war: War; kills: number; goods: number; hungry: number; /** Hours of people by what they were at. */ time: Record<string, number> }
const key = (j: Job): string => JSON.stringify(j);

export function days(plan: FrontPlan, people: number, count: number, seed: number, o: { comes?: number; trace?: boolean } = {}): Days {
  let war = newWar(plan, 0, seed); const dice = { dice: seed * 7919 }, land = plan.lands[0]!, mine = idsOf(plan).filter((id) => landOf(id) === land.id), out: Days = { ours: [], wonOn: null, taken: 0, lost: 0, firstOn: null, news: [], war, kills: 0, goods: 0, hungry: 0, time: {} };
  let doing = '';
  const hear = (l: readonly News[]): void => { for (const n of l) { out.news.push({ ...n, at: war.now }); if (n.t === 'front' && n.fresh && landOf(n.node) === land.id) { out.taken++; out.firstOn ??= war.now / HOUR / 24; } else if (n.t === 'lost') out.lost++; else if (n.t === 'hungry') out.hungry++; if (o.trace && ['front', 'lost', 'bannerDown', 'storm', 'stormOver', 'broken', 'campUp', 'hungry', 'won', 'captainDead', 'held', 'marching', 'picket', 'planted'].includes(n.t)) { const q = 'node' in n && n.node && war.nodes[n.node]; console.log(`${(war.now / HOUR / 24).toFixed(3)} ${JSON.stringify(n)}${q && q.contest ? ` left ${q.contest.left.toFixed(0)} soldiers ${q.garrison.toFixed(0)} growth ${q.growth} goods ${total(q.goods).toFixed(0)} online ${war.online} doing ${doing}` : ''}`); } } };
  const act = (d: Deed): void => { const r = deed(plan, war, d); war = r.war; hear(r.news); }, kill = (much: number): void => { out.kills += much; };
  const place = (id: NodeId): { x: number; z: number } => nodeOf(plan, id), picket = (id: string): { x: number; z: number } => plan.pickets.find((p) => p.id === id)!;
  const step = 20 * S;
  for (let day = 0; day < count; day++) {
    const start = day * 24 * HOUR + RATES.from, bands: Band[] = [];
    for (let left = Math.round(people * (o.comes ?? 1)); left > 0;) { const n = Math.min(RATES.band, left), from = start + roll(dice) * RATES.spread; left -= n; const at = place(mine[0]!); bands.push({ n, from, to: from + RATES.evening * (1 - RATES.own), x: at.x, z: at.z, job: null, there: 0, until: 0, part: 0, bag: 0 }); }
    { const r = advance(plan, war, { now: start, online: 0 }); war = r.war; hear(r.news); }
    let target: NodeId[] = [];
    for (const end = start + RATES.spread + RATES.evening; war.now < end;) {
      const now = war.now, on = bands.filter((b) => now >= b.from && now < b.to), online = on.reduce((m, b) => m + b.n, 0), force = (id: NodeId): number => forceAt(war, id);
      const at = (j: Job): number => on.reduce((m, b) => m + (b.job && key(b.job) === key(j) && now >= b.there ? b.n : 0), 0), going = (j: Job): number => on.reduce((m, b) => m + (b.job && key(b.job) === key(j) ? b.n : 0), 0);
      // ── What there is to do, the most urgent first ──
      const jobs: { j: Job; want: number; x: number; z: number }[] = [], add = (j: Job, want: number, p: { x: number; z: number }): void => { if (want > 0) jobs.push({ j, want, x: p.x, z: p.z }); };
      for (const id of mine) { const c = war.nodes[id].contest; if (c?.planted && c.left >= 1) add({ k: 'fight', at: id }, Math.max(5, Math.round(c.left / 13)), place(id)); }
      for (const p of plan.pickets) { const q = war.pickets[p.id]!; if (q.fight) add({ k: 'fight', at: p.id }, Math.max(4, Math.round(q.fight.left / 13)), p); }
      for (const id of mine) if (war.nodes[id].phase === 'contested' && !war.nodes[id].contest?.planted) add({ k: 'hands', node: id }, 3, place(id));
      for (const c of war.convoys) if (c.kind === 'pioneers' && c.ours) add({ k: 'walk', convoy: c.id }, 5, place(c.from));
      // Goods: what the places will want until the day after tomorrow, what our camps, wagons and builders want.
      const held = mine.filter((id) => isOurs(war.nodes[id]) && nodeOf(plan, id).ring > 0), minutesLeft = Math.max(5 * MIN, start + RATES.spread * 0.6 + RATES.evening * (1 - RATES.own) - now);
      const wants = held.reduce((m, id) => m + Math.max(0, eatsAt(plan, war.nodes[id], id) * 1.5 - total(war.nodes[id].goods)), 0), bricks = held.reduce((m, id) => m + (war.nodes[id].phase === 'front' ? WAR.order.reduce((k, p) => k + WAR.plots[p].goods * (1 - (war.nodes[id].plots[p] ?? 0)), 0) : 0), 0);
      const home = war.nodes[mine[0]!], tools = WAR.order.reduce((k, p) => k + WAR.plots[p].goods * (1 - (home.plots[p] ?? 0)), 0), camps = target.reduce((m, id) => m + (war.nodes[id].before ? war.nodes[id].before!.need - war.nodes[id].before!.given : 0), 0);
      const missing = wants + Math.min(bricks, 200) * 0.6 + Math.min(tools, 100) + camps, hungry = held.some((id) => lastsAt(plan, war.nodes[id], id) < 0.5), porters = Math.min(online, Math.ceil((missing * RATES.good) / minutesLeft));
      if (hungry) add({ k: 'goods' }, Math.max(porters, 3), { x: NaN, z: NaN });
      // Where to go next: what is next to ours and nearest to falling. As many at once as there are people for it.
      target = target.filter((id) => war.nodes[id].phase === 'enemy');
      const free = online - jobs.reduce((m, q) => m + Math.min(q.want, going(q.j) || q.want), 0) - (hungry ? 0 : porters);
      const could = mine.filter((id) => war.nodes[id].phase === 'enemy' && linksOf(plan, id).some((l) => isOurs(war.nodes[l.to])) && yardFor(plan, war, id) !== null && !target.includes(id)).sort((a, b) => force(a) + depthOf(plan, a) * 150 - force(b) - depthOf(plan, b) * 150);
      while (could.length && free > target.reduce((m, id) => m + placeSize(nodeOf(plan, id)).people * 0.8, 0) + (target.length ? 6 : 0)) target.push(could.shift()!);
      for (const id of target) {
        const n = war.nodes[id], size = placeSize(nodeOf(plan, id)), why = whyInside(plan, war, id), p = place(id);
        if (!n.before) {
          if (whyNotCamp(plan, war, id) === null) { act({ t: 'dig', node: id }); continue; }
          // The picket on the road from the nearest of ours goes first.
          const l = linksOf(plan, id).filter((q) => isOurs(war.nodes[q.to])).sort((a, b) => a.length - b.length)[0]; for (const q of l ? picketsOn(plan, l.way) : []) if (war.pickets[q.id]!.by === 'them') add({ k: 'picket', id: q.id, hold: false }, 5, q);
        }
        // Those on the roads by which it is fed: taken, and held.
        if ((n.before?.built ?? 0) >= 1) for (const l of linksOf(plan, id)) if (war.nodes[l.to].phase === 'enemy' && !isWon(war, landOf(l.to))) for (const q of picketsOn(plan, l.way)) { const s = war.pickets[q.id]!; if (s.by === 'them' || (s.by === 'none' && whyNotMan(plan, war, q.id) === null)) add({ k: 'picket', id: q.id, hold: true }, 5, q); }
        if (n.before && n.before.given < n.before.need) add({ k: 'camp', node: id }, Math.min(10, Math.ceil(((n.before.need - n.before.given) * RATES.good) / (25 * MIN))), p);
        else if (n.before && n.before.built < 1) add({ k: 'hands', node: id }, 3, p);
        if (why === 'men' || n.stormUntil !== undefined || n.captain === 'out') add({ k: 'wear', node: id }, Math.round(size.people * 1.7), p);
        else if (why === 'ward' || why === 'storm') add({ k: 'wear', node: id }, Math.round(size.people * 1.7), p);
        else if (why === 'rams' && n.before && (war.nodes[n.before.from].plots.workshop ?? 0) >= 1) add({ k: 'hands', node: id }, 3, place(n.before.from));
      }
      for (const id of mine) { const l = war.nodes[id].loading; if (l && l.convoy === null) add({ k: 'hands', node: id }, 4, place(l.from)); }
      if (!hungry && porters > 0) jobs.splice(Math.min(jobs.length, Math.max(0, jobs.findIndex((q) => q.j.k === 'wear'))), 0, { j: { k: 'goods' }, want: porters, x: NaN, z: NaN });
      // Nothing to do at the front: they bring what they find.
      add({ k: 'goods' }, held.length || tools > 0 ? 999 : 0, { x: NaN, z: NaN });
      // ── Who does it ──
      const has = new Map<string, number>(); for (const q of jobs) has.set(key(q.j), 0);
      for (const b of on) if (b.job) { const k = key(b.job); if (!has.has(k) || now >= b.until) b.job = null; else has.set(k, has.get(k)! + b.n); }
      for (const q of jobs) {
        const k = key(q.j), urgent = q.j.k === 'fight';
        while (has.get(k)! < q.want) {
          const who = on.filter((b) => !b.job || (urgent && b.job.k !== 'fight' && !(b.job.k === 'wear' && war.nodes[b.job.node].stormUntil !== undefined))).sort((a, b) => Number(a.job !== null) - Number(b.job !== null) || (Number.isNaN(q.x) ? 0 : Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z)))[0];
          if (!who) break;
          who.job = q.j; who.part = 0; const far = Number.isNaN(q.x) ? 0 : Math.hypot(who.x - q.x, who.z - q.z); who.there = now + (far / RATES.walk) * S; if (!Number.isNaN(q.x)) { who.x = q.x; who.z = q.z; } who.until = who.there + (q.j.k === 'goods' ? 12 : 60) * MIN; has.set(k, has.get(k)! + who.n);
        }
      }
      doing = on.map((b) => (b.job ? `${b.job.k}${'at' in b.job ? b.job.at : ''}${now >= b.there ? '' : '>'}` : '-')).join(' ');
      // ── And what comes of it ──
      const near: NonNullable<Around['near']> = {}, acted: NonNullable<Around['acted']> = {}, pickets: Record<string, { foes: number; friends: number }> = {}, wagons: Record<number, { foes: number; friends: number }> = {};
      const done = new Set<string>();
      for (const b of on) { const k = !b.job ? 'idle' : now < b.there ? 'road' : b.job.k === 'wear' ? `wear ${whyInside(plan, war, b.job.node) ?? 'captain'}` : b.job.k; out.time[k] = (out.time[k] ?? 0) + (b.n * step) / HOUR; }
      for (const b of on) {
        const j = b.job; if (!j || now < b.there || done.has(key(j))) continue; done.add(key(j));
        const all = on.filter((q) => q.job && key(q.job) === key(j) && now >= q.there), n = all.reduce((m, q) => m + q.n, 0), falls = (n * step * RATES.fights) / RATES.man / (n < 4 ? RATES.few : 1); b.part += j.k === 'goods' || j.k === 'camp' ? (n * step) / RATES.good : falls;
        const whole = Math.floor(b.part);
        switch (j.k) {
          case 'goods': case 'camp': {
            if (b.part < 8) break; b.part -= whole; out.goods += whole;
            if (j.k === 'camp') { act({ t: 'bring', node: j.node, n: whole }); break; }
            const to = [...mine].filter((id) => isOurs(war.nodes[id]) && war.nodes[id].phase !== 'contested').sort((x, y) => { const d = (id: NodeId): number => (nodeOf(plan, id).ring === 0 ? (tools > 0 || held.length === 0 ? 0.6 + total(war.nodes[id].goods) / 120 : 3 + total(war.nodes[id].goods) / 200) : (total(war.nodes[id].goods) - (bricks > 0 ? 10 : 0)) / eatsAt(plan, war.nodes[id], id)); return d(x) - d(y); })[0];
            if (to) act({ t: 'give', node: to, good: nodeOf(plan, to).good, n: whole });
            break;
          }
          case 'fight': {
            const id = j.at as NodeId, c = war.nodes[id]?.contest;
            if (c?.planted) { near[id] = n; acted[id] = { foes: Math.max(0, Math.min(20, (c.left - n * 7) / 3)), friends: n }; const k = Math.min(whole, Math.ceil(c.left)); if (k > 0) act({ t: 'foe', node: id, worth: k }); kill(k); b.part -= whole; break; }
            const q = war.pickets[j.at]; if (q?.fight) { pickets[j.at] = { foes: Math.max(0, Math.min(20, (q.fight.left - n * 7) / 3)), friends: n }; if (whole > 0) act({ t: 'picket', picket: j.at, worth: whole }); kill(whole); b.part -= whole; }
            break;
          }
          case 'picket': {
            const q = war.pickets[j.id]!; if (q.by === 'them') { const k = Math.min(whole, Math.floor(q.stand)); if (k > 0) act({ t: 'picket', picket: j.id, worth: k }); kill(k); b.part -= whole; }
            if (war.pickets[j.id]!.by === 'none') { if (j.hold && homeFor(plan, war, j.id)) act({ t: 'man', picket: j.id }); for (const q of all) q.job = null; } else if (war.pickets[j.id]!.by === 'ours') for (const q of all) q.job = null;
            break;
          }
          case 'hands': {
            const m = war.nodes[j.node], l = m.loading; b.part = 0;
            if (m.phase === 'contested' && !m.contest?.planted) act({ t: 'plant', node: j.node });
            else if (m.before && m.before.built < 1) act({ t: 'raise', node: j.node, ms: step * n * 0.8 });
            else if (m.before) act({ t: 'forge', node: j.node, ms: step * n * 0.8 });
            else if (l && l.convoy === null) act({ t: 'load', node: l.from, n: (n * step) / (25 * S) });
            break;
          }
          case 'walk': { const c = war.convoys.find((q) => q.id === j.convoy); if (!c) break; if (c.ambush?.out) { const k = Math.min(whole, Math.ceil(c.ambush.men)); for (let i = 0; i < k; i++) act({ t: 'raider', convoy: c.id }); kill(k); wagons[c.id] = { foes: Math.min(6, c.ambush.men), friends: n }; } b.part = 0; const to = place(c.via[0]!); for (const q of all) { q.x = to.x; q.z = to.z; } break; }
          case 'wear': {
            const { node: id } = j, m = war.nodes[id]; near[id] = n; if (m.phase !== 'enemy') break;
            let k = whole; b.part -= whole; const why = whyInside(plan, war, id);
            if (m.captain === 'out') { if (b.part > 0 || k > 0) { b.bag += step * n; if (b.bag > 14 * MIN) { b.bag = 0; act({ t: 'captain', node: id }); act({ t: 'plant', node: id }); kill(3); } } break; }
            if (why === 'ward') { b.bag += step * n; if (b.bag > 12 * MIN) { b.bag = 0; act({ t: 'ward', node: id }); } break; }
            // Enough of us to be quicker than they are, and enough of the evening left for it.
            if (why === 'storm') { if ((n * RATES.fights) / RATES.man > 1.25 / paceAt(plan, war, id) && bands.filter((q) => q.to > now).reduce((s, q) => s + Math.min(1, (q.to - now) / (35 * MIN)) * q.n, 0) > n * 0.8) act({ t: 'storm', node: id }); else break; }
            for (let guard = 0; k > 0 && guard < 400; guard++) {
              const v = war.nodes[id]; if (v.phase !== 'enemy' || v.captain === 'out') break; const camp = v.camps.findIndex((c) => c.men >= 1), some = (men: number): number => Math.max(1, Math.min(k, Math.floor(men)));
              const storm = v.stormUntil !== undefined;
              if (storm && v.siege) {
                if (camp >= 0 && v.siege.won === 0) { const m = some(v.camps[camp]!.men); act({ t: 'camp', node: id, camp, worth: m }); k -= m; kill(m); continue; }
                const s = v.siege, st = s.won as 0 | 1 | 2; if (s.won >= 3) break; if (s.push?.until) { const m = some(s.push.men); act({ t: 'push', node: id, worth: m }); k -= m; kill(m); continue; }
                const held = heldBy(streetsOf(nodeOf(plan, id))!, s, st), c = s.stages[st]!; if (held && c.men <= c.full * 0.6) { act({ t: 'thing', node: id, key: held.key }); k -= 4; continue; } if (c.men >= 1) { const m = some(c.men); act({ t: 'street', node: id, stage: st, worth: m }); k -= m; kill(m); continue; } break;
              }
              if (camp >= 0) { const m = some(v.camps[camp]!.men); act({ t: 'camp', node: id, camp, worth: m }); k -= m; kill(m); continue; }
              if (storm && v.yard.men >= 1) { const m = some(v.yard.men); act({ t: 'yard', node: id, worth: m }); k -= m; kill(m); continue; }
              break;
            }
            break;
          }
        }
      }
      const r = advance(plan, war, { now: now + step, online: Math.max(online, 0), near, acted, wagons, pickets }); war = r.war; hear(r.news);
      if (isWon(war, land.id)) break;
    }
    out.ours.push(mine.filter((id) => isOurs(war.nodes[id]) && nodeOf(plan, id).ring > 0).length);
    if (isWon(war, land.id)) { out.wonOn = day + 1; break; }
  }
  out.war = war; return out;
}
