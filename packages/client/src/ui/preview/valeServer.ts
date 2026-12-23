import {
  enderOf, goalCountOf, GOODS, itemPrice, itemWorth, LESSONS, lessonState, PEOPLE, TALE_IDS, TALES, taleGifts, vendorGear,
  type PersonId, type Service, type TaleOffer, type WireTale,
} from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import { markOver } from '../logic/tales.ts';
import type { Fake } from './fake.ts';

/** Just enough of the server's side of Briarvale to click through it by hand. Rules and prices are the real, shared ones. */
export interface ValeServer {
  put(who: PersonId, dx?: number, dz?: number): ClientEntity;
  talk(who: PersonId): void;
  /** Tales as [id, status, progress]. */
  log(list: [string, WireTale['status'], number?][], done?: string[]): void;
  shop(who: PersonId): void;
  trainer(who: PersonId): void;
}

const LAG = 70;
const later = (fn: () => void) => { setTimeout(fn, LAG); };

export function serveVale(f: Fake): ValeServer {
  const { state, bus, intents } = f, people = new Map<PersonId, ClientEntity>();
  let speaker: PersonId | null = null;
  /** What the server knows. The player hears of it a moment after the answer, as in the real one: 'talk' first, 'tales' at the end of the tick. */
  let mine = state.tales;
  const cls = () => state.classId ?? 'warrior';
  const refuse = (text: string) => bus.emit({ e: 'local:notice', text, kind: 'error' });
  const inv = (change: Partial<Fake['state']['inv']>) => { state.inv = { ...state.inv, ...change }; bus.emit({ e: 'local:inventory' }); };
  const pockets = (id: string, n: number) => { const goods = { ...state.inv.goods, [id]: (state.inv.goods[id] ?? 0) + n }; if (goods[id]! <= 0) delete goods[id]; return goods; };
  const marks = () => { for (const [id, e] of people) { const m = markOver(id, state.tales, state.me.level, cls()); e.meta = { ...e.meta, mark: m === 'ready' ? '?' : m === 'offer' ? '!' : null }; } };

  const wire = (id: string, status: WireTale['status'], n = 0): WireTale => {
    const d = TALES[id]!, to = PEOPLE[enderOf(d, cls())], g = d.goals[0]!;
    const wild = 'area' in g ? state.zoneDef!.spawns.filter((s) => (g.t === 'kill' && g.enemies.includes(s.enemy)) || (g.t === 'collect' && g.from.includes(s.enemy))) : [];
    return { id, status, parts: [status === 'ready' && g.t !== 'talk' ? goalCountOf(g) : n], goals: status === 'ready' || !wild.length ? [{ x: to.x, z: to.z, r: 5 }] : [{ x: wild[0]!.x, z: wild[0]!.z, r: 34 }] };
  };
  const know = (log: WireTale[], done = mine.done) => { mine = { log, done }; };
  const tell = () => { state.tales = mine; marks(); bus.emit({ e: 'local:tales' }); };

  const offers = (who: PersonId): TaleOffer[] => TALE_IDS.flatMap((id): TaleOffer[] => {
    const d = TALES[id]!, have = mine.log.find((t) => t.id === id), ends = enderOf(d, cls()) === who;
    if (have) return ends ? [{ id, status: have.status }] : d.giver === who ? [{ id, status: 'active' }] : [];
    if (d.giver !== who || mine.done.has(id) || !d.after.every((a) => mine.done.has(a))) return [];
    return [{ id, status: state.me.level < d.minLevel ? 'level' : 'available' }];
  });
  const talk = (who: PersonId) => {
    speaker = who;
    const p = PEOPLE[who], s: Service[] = [];
    if (p.vendor) s.push('trade');
    if (p.trainer === cls()) s.push('train');
    if (p.inn) s.push('rest');
    if (p.coach) s.push('travel');
    bus.emit({ e: 'local:talk', npc: people.get(who)!.id, who, text: p.lines[0]!, tales: offers(who), services: s });
  };
  const shop = (who: PersonId) => { state.shop = { npc: people.get(who)!.id, vendor: PEOPLE[who].vendor!, buyback: [] }; bus.emit({ e: 'local:shop' }); };
  const trainer = (who: PersonId) => { state.trainer = people.get(who)!.id; bus.emit({ e: 'local:trainer' }); };

  Object.assign(intents, {
    quest(action: 'accept' | 'abandon' | 'turnin', id: string, rewardChoice = 0) {
      later(() => {
        const d = TALES[id]!, rest = mine.log.filter((t) => t.id !== id);
        if (action === 'accept') know([...rest, wire(id, d.goals.every((g) => g.t === 'talk') ? 'ready' : 'active')]);
        else if (action === 'abandon') know(rest);
        else {
          know(rest, new Set(mine.done).add(id));
          bus.emit({ e: 'xp', amt: d.rewards.xp, reason: 'quest' });
          const gear = taleGifts(d, cls())[rewardChoice];
          let goods = state.inv.goods;
          for (const [g, n] of Object.entries(d.rewards.goods ?? {})) goods = { ...goods, [g]: (goods[g] ?? 0) + n };
          bus.emit({ e: 'loot', items: gear ? [gear] : [], coins: d.rewards.coins, goods: d.rewards.goods ?? {}, from: 'quest' });
          inv({ coins: state.inv.coins + d.rewards.coins, goods, bag: gear ? [...state.inv.bag, gear] : state.inv.bag });
        }
        if (speaker) talk(speaker);
        tell();
      });
    },
    service(_npc: number, what: Service) {
      later(() => {
        if (what === 'trade') shop(speaker!); else if (what === 'train') trainer(speaker!);
        else if (what === 'rest') { f.aura(state.me, 'rested', 1_200_000, 1_200_000); bus.emit({ e: 'aura', dst: state.me.id, src: state.me.id, aura: 'rested', on: true }); }
      });
    },
    buy(id: string, n = 1) {
      later(() => {
        const gear = vendorGear(state.shop!.vendor, cls()).find((g) => g.uid === id), cost = gear ? itemPrice(gear) : GOODS[id]!.price * n;
        if (state.inv.coins < cost) { refuse('Not enough coin.'); return; }
        inv(gear ? { coins: state.inv.coins - cost, bag: [...state.inv.bag, { ...gear, uid: `b${Math.random()}` }] } : { coins: state.inv.coins - cost, goods: pockets(id, n) });
      });
    },
    sell(id: string, n = 1) {
      later(() => {
        const it = state.inv.bag.find((i) => i.uid === id);
        if (it) { inv({ coins: state.inv.coins + itemWorth(it), bag: state.inv.bag.filter((i) => i !== it) }); state.shop = { ...state.shop!, buyback: [it, ...state.shop!.buyback].slice(0, 8) }; bus.emit({ e: 'local:shop' }); } else inv({ coins: state.inv.coins + GOODS[id]!.worth * n, goods: pockets(id, -n) });
      });
    },
    buyBack(uid: string) { later(() => { const it = state.shop!.buyback.find((i) => i.uid === uid)!; state.shop = { ...state.shop!, buyback: state.shop!.buyback.filter((i) => i !== it) }; inv({ coins: state.inv.coins - itemWorth(it), bag: [...state.inv.bag, it] }); bus.emit({ e: 'local:shop' }); }); },
    sellJunk() { later(() => { let { coins } = state.inv; const goods: Record<string, number> = {}; for (const [id, n] of Object.entries(state.inv.goods)) if (GOODS[id]!.kind === 'junk') coins += GOODS[id]!.worth * n; else goods[id] = n; inv({ coins, goods }); }); },
    train(abil: string) {
      later(() => {
        const l = LESSONS[cls()].find((x) => x.abil === abil && lessonState(x, state.self.known, state.me.level, state.inv.coins) === 'open');
        if (!l) { refuse('Not yet.'); return; }
        state.self = { ...state.self, known: { ...state.self.known, [abil]: l.rank } };
        inv({ coins: state.inv.coins - l.cost });
        bus.emit({ e: 'learned', abil, rank: l.rank });
      });
    },
    useGood(id: string) { later(() => { inv({ goods: pockets(id, -1) }); f.cooldown(`goods:${GOODS[id]!.kind}`, GOODS[id]!.kind === 'food' ? 1500 : 45_000); bus.emit({ e: 'consume', id: state.me.id, good: id }); }); },
  });

  return {
    put(who, dx, dz) {
      const p = PEOPLE[who], x = dx === undefined ? p.x - f.base.x : dx, z = dz === undefined ? p.z - f.base.z : dz;
      const e = f.person('npc', p.look, p.name, x, z, { use: 'talk', usable: true, ms: 0, quest: null, mark: null, who, title: p.title, services: [p.vendor ? 'trade' : '', p.trainer ? 'train' : '', p.inn ? 'rest' : '', p.coach ? 'travel' : ''].filter(Boolean).join(',') });
      people.set(who, e);
      marks();
      return e;
    },
    talk, shop, trainer,
    log(list, done = []) { know(list.map(([id, s, n]) => wire(`tale:${id}`, s, n)), new Set(done.map((d) => `tale:${d}`))); tell(); },
  };
}
