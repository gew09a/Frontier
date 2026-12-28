import { DUNGEONS, DUNGEON_IDS, dungeonZone, groundOf, mulberry32, rollItem, shown, type ClassId, type ItemInstance, type Offer, type WireBarter, type WireDungeon, type ZoneId } from '@frontier/shared';
import type { PartyMemberView } from '../../game/party/partyState.ts';
import type { Fake } from './fake.ts';
import { LAND_SCENES } from './landScenes.ts';
import type { Scene } from './scenes.ts';
import { VALE_SCENES } from './valeScenes.ts';

const id = DUNGEON_IDS[0]!, def = DUNGEONS[id];
const mate = (name: string, classId: ClassId, o: Partial<PartyMemberView> = {}): PartyMemberView => ({ who: name, name, classId, level: 12, id: null, zone: id, here: true, isMe: false, leads: false, hp: 400, maxHp: 400, res: 60, maxRes: 100, x: 0, z: 0, dead: false, ...o });
/** Five of them: one hurt and poisoned, one dead, one far away, one somewhere else. */
function crew(f: Fake): void {
  const me = f.state.me, near = f.ally('mage', 'Isolde', -3, 1.5, { hp: 130 }), far = { x: me.x + 40, z: me.z };
  near.hp = 130; near.maxHp = 330;
  f.aura(near, 'dragged', 2500, 1800, 99); f.aura(near, 'inked', 6000, 4100, 99);
  f.state.party = { leading: true, members: [mate(me.name, 'warrior', { isMe: true, leads: true, id: me.id, x: me.x, z: me.z }), mate('Isolde', 'mage', { id: near.id, hp: 130, maxHp: 330, res: 82, x: near.x, z: near.z }), mate('Teodor', 'ranger', { id: 900, dead: true, hp: 0, x: me.x + 6, z: me.z + 4 }), mate('Wren', 'mage', { id: 901, hp: 280, maxHp: 330, ...far }), mate('Brakka', 'warrior', { here: false, zone: 'briarvale' })] };
  f.bus.emit({ e: 'local:party' });
}
/** One beside me, one far off in the same country, one dead, one in another country altogether. */
function scattered(f: Fake, zone: ZoneId, other: ZoneId, far: readonly [x: number, z: number]): void {
  const me = f.state.me, near = f.ally('mage', 'Isolde', me.x + 9, me.z + 5, { hp: 330 });
  f.state.party = { leading: true, members: [mate(me.name, 'warrior', { zone, isMe: true, leads: true, id: me.id, x: me.x, z: me.z }), mate('Isolde', 'mage', { zone, id: near.id, x: near.x, z: near.z }), mate('Thanasimos', 'warrior', { zone, id: 900, x: me.x + far[0], z: me.z + far[1] }), mate('Teodor', 'ranger', { zone, id: 901, dead: true, x: me.x - far[1] * 0.4, z: me.z + far[0] * 0.3 }), mate('Wren', 'mage', { zone: other, here: false, id: 902 })] };
  f.bus.emit({ e: 'local:party' });
}
const withMates = (of: Scene, zone: ZoneId, other: ZoneId, far: readonly [number, number]): Scene => ({ ...of, run(f, at, open) { of.run(f, at, open); scattered(f, zone, other, far); } });
/** The same, and two waypoints, mine and one far off, and two pings. */
const withMarks = (of: Scene, zone: ZoneId): Scene => ({ ...of, run(f, at, open) {
  of.run(f, at, open);
  const m = f.state.party!.members, me = f.state.me, now = performance.now();
  m[0]!.way = { zone, x: me.x + 24, z: me.z - 30 }; m[2]!.way = { zone, x: me.x - 150, z: me.z + 40 };
  at(1100, () => { f.state.pings = [{ who: m[1]!.who, x: me.x - 28, z: me.z - 22, at: now + 700 }, { who: m[3]!.who, x: me.x + 200, z: me.z + 90, at: now + 900 }]; });
} });
const known = (name: string, classId: ClassId, level: number) => ({ who: name, name, classId, level });
/** Friends who are on and friends who are not, two requests, and the crowd of an evening. */
function company(f: Fake): void {
  f.state.friends = {
    at: performance.now(), listed: true, kept: true, asks: [known('Wren', 'mage', 9)], asked: [known('Una Mae', 'ranger', 3)], blocked: [known('Grubb', 'warrior', 2)],
    friends: [{ ...known('Thanasimos', 'warrior', 14), at: 'Larkwell, Briarvale', gone: null }, { ...known('Isolde', 'mage', 12), at: 'The Drowned Abbey', gone: null }, { ...known('Teodor', 'ranger', 21), at: null, gone: 7300 }, { ...known('Brakka', 'warrior', 6), at: null, gone: 86_400 * 3 }],
  };
  f.state.around = [{ name: 'Isolde', classId: 'mage', level: 12, at: 'The Drowned Abbey', is: 'friend' }, { name: 'Marlo', classId: 'ranger', level: 4, at: 'Briarvale', is: null }, { name: 'Odalind of Rook', classId: 'warrior', level: 17, at: 'Hollowdown', is: null }, { name: 'Thanasimos', classId: 'warrior', level: 14, at: 'Briarvale', is: 'friend' }, { name: 'Una Mae', classId: 'ranger', level: 3, at: 'Briarvale', is: 'asked' }, { name: 'Wren', classId: 'mage', level: 9, at: 'Hollowdown', is: 'asks' }];
  f.bus.emit({ e: 'local:friends' }); f.bus.emit({ e: 'local:around' });
}
/** Two at a table: what I offer comes back as if a server had looked at it. */
function deal(f: Fake, o: { swap?: boolean; locked?: boolean; full?: boolean } = {}): (over: Partial<WireBarter>) => void {
  const roll = (base: string, ilvl: number, rarity: ItemInstance['rarity'], seed: number): ItemInstance => rollItem(base, ilvl, rarity, mulberry32(seed), `d${seed}`);
  const bag = [roll('sword', 14, 'rare', 1), roll('mail_head', 12, 'uncommon', 2), roll('ring', 13, 'epic', 3), roll('charm', 9, 'common', 4), { ...roll('axe', 11, 'rare', 5), bound: true }, roll('staff', 16, 'rare', 6)];
  f.state.inv = { ...f.state.inv, bag, coins: 48_312, goods: { potion: 7, bread: 12, thin_hide: 44, bloom: 18, horse_brown: 1 } };
  f.bus.emit({ e: 'local:inventory' });
  const things = [{ item: roll('bow', 13, 'epic', 11) }, { item: roll('staff', 24, 'rare', 12) }, { item: roll('cloak', 12, 'uncommon', 13) }, { good: 'might', n: 4 }, ...(o.full ? [21, 22, 23, 24].map((s) => ({ item: roll('ring', 10 + (s % 9), 'rare', s) })) : [])];
  let b: WireBarter = { name: 'Thanasimos', classId: 'ranger', level: 14, rev: 1, openAt: 0, n: 0, mine: { things: [], coins: 0, locked: false, accepted: false }, theirs: { things, coins: 12_050, locked: o.locked ?? false, accepted: false } };
  const tell = (over: Partial<WireBarter>): void => { b = { ...b, ...over }; f.state.barter = b; f.bus.emit({ e: 'local:barter' }); };
  f.intents.barter = (cmd) => {
    if (cmd.k === 'offer') { const next: Offer = { things: cmd.things, coins: cmd.coins }; setTimeout(() => tell({ n: cmd.n, rev: b.rev + 1, openAt: f.state.serverNow() + 1500, mine: { things: shown(f.state.inv!, next), coins: next.coins, locked: false, accepted: false } }), 40); }
    if (cmd.k === 'lock') tell({ mine: { ...b.mine, locked: cmd.on, accepted: false } });
    if (cmd.k === 'accept') tell({ mine: { ...b.mine, accepted: true } });
  };
  tell({});
  return tell;
}
const pick = (...uids: string[]): void => { for (const u of uids) document.querySelector<HTMLElement>(`.win--bag [data-uid="${u}"]`)?.click(); };
const pickGood = (id: string, times: number): void => { for (let i = 0; i < times; i++) document.querySelector<HTMLElement>(`.win--bag [data-good="${id}"]`)?.click(); };

/** Inside, at a place, with this much behind one. */
function inside(f: Fake, x: number, z: number, o: Partial<WireDungeon> = {}): void {
  const { state } = f as unknown as { state: Record<string, unknown> };
  f.state.self.combat = false;
  state.zone = id; state.zoneDef = dungeonZone(def);
  f.stand(x, z);
  const now = f.state.serverNow();
  f.state.dungeon = { id, size: 5, startedAt: now - 754_000, endedAt: null, open: def.gates.filter((g) => g.open).map((g) => g.id), used: [], checkpoint: 'cloister', bosses: { gudgeon: 'down', scrivener: 'up', precentor: 'up', cellarer: 'up', abbot: 'up' }, pools: Object.fromEntries(def.pools.map((p) => { const y = p.levels[p.start]!; return [p.id, { from: y, to: y, start: 0, end: 0 }]; })), ...o };
  f.bus.emit({ e: 'local:dungeon', was: null });
}

export const PARTY_SCENES: Record<string, Scene> = {
  party: { freeze: 1200, run(f) { f.player('warrior', 12); inside(f, 36, 22); crew(f); } },
  /** Somebody asks me to join them. */
  invite: { freeze: 900, run(f, at) { f.player('ranger', 12); at(200, () => { f.state.invite = { from: 'Isolde', until: f.state.serverNow() + 24_000 }; f.bus.emit({ e: 'local:invite' }); }); } },
  /** A boss with a name, a cast on him, frames on the left. */
  hallboss: { ash: 2, freeze: 1100, run(f) { f.player('warrior', 12); inside(f, 0, 14, { bosses: { gudgeon: 'down', scrivener: 'down', precentor: 'fight', cellarer: 'up', abbot: 'up' } }); crew(f); const b = f.enemy('precentor', 1, -5); b.state = 'combat'; b.target = f.state.me.id; b.hp = Math.round(b.maxHp * 0.62); f.target(b); f.aura(b, 'harmony', 0, 0, b.id); f.cast(b, 'e_hymn', 0.4); } },
  hallmap: { freeze: 1200, run(f, at, open) { f.player('warrior', 12); inside(f, 4, -20, { bosses: { gudgeon: 'down', scrivener: 'down', precentor: 'up', cellarer: 'down', abbot: 'up' } }); crew(f); at(150, () => open('KeyM')); } },
  /** The plan of a wide dungeon after somebody has been everywhere: &id=drowned_abbey &room=<where I stand> &skip=<rooms nobody has seen>. */
  widemap: { freeze: 19_000, run(f, at, open) {
    const q = new URLSearchParams(location.search), wid = (q.get('id') ?? id) as typeof id, d = DUNGEONS[wid], g = groundOf(wid), skip = new Set((q.get('skip') ?? '').split(',')), first = d.checkpoints[0]!; f.player('warrior', 12); inside(f, first.x, first.z);
    const { state } = f as unknown as { state: Record<string, unknown> }; state.zone = wid; state.zoneDef = dungeonZone(d); f.state.dungeon = { ...f.state.dungeon!, id: wid, checkpoint: first.id, bosses: Object.fromEntries(d.bosses.map((b) => [b.id, 'up'])) } as WireDungeon; f.bus.emit({ e: 'local:dungeon', was: null });
    const spots = d.rooms.filter((r) => !skip.has(r.id)).flatMap((r) => { for (const t of g.tiers) { const { minX, maxX, minZ, maxZ } = t.bounds; for (let i = 0; i < 9000; i++) { const x = minX + ((i * 0.7548777) % 1) * (maxX - minX), z = minZ + ((i * 0.5698403) % 1) * (maxZ - minZ); if (t.at(x, z)?.room.id === r.id) return [{ id: r.id, x, z, sheet: t.sheet }]; } } return []; });
    const go = (p: { x: number; z: number; sheet: number }): void => { f.stand(p.x, p.z); f.state.me!.sheet = p.sheet; }; spots.forEach((p, i) => at(300 + i * 300, () => go(p))); at(600 + spots.length * 300, () => { go(spots.find((p) => p.id === q.get('room')) ?? spots[0]!); open('KeyM'); });
  } },
  halldone: { freeze: 1500, run(f, at) { f.player('warrior', 13); inside(f, 0, -16); crew(f); at(200, () => { const was = f.state.dungeon!; f.state.dungeon = { ...was, endedAt: f.state.serverNow(), bosses: Object.fromEntries(Object.keys(was.bosses).map((b) => [b, 'down'])) } as WireDungeon; f.bus.emit({ e: 'local:dungeon', was }); }); } },
  deal: { freeze: 2600, run(f, at) { f.player('warrior', 12); at(100, () => deal(f, { full: true })); at(500, () => { pick('d1', 'd3'); pickGood('potion', 3); pickGood('thin_hide', 2); }); } },
  dealswap: { freeze: 1900, run(f, at) {
    f.player('warrior', 12);
    at(100, () => {
      const tell = deal(f, { locked: true });
      at(400, () => pick('d1', 'd3'));
      at(900, () => tell({ mine: { ...f.state.barter!.mine, locked: true } }));
      at(1500, () => { const t = f.state.barter!.theirs, [first, second, ...rest] = t.things; void second; tell({ rev: 90, openAt: f.state.serverNow() + 1500, theirs: { ...t, things: [first!, { item: rollItem('charm', 3, 'common', mulberry32(40), 'other') }, ...rest], coins: 120 } }); });
    });
  } },
  dealdone: { freeze: 2600, run(f, at) { f.player('mage', 12); at(100, () => { const tell = deal(f, { locked: true }); at(300, () => pick('d1', 'd3', 'd6')); at(500, () => tell({ mine: { ...f.state.barter!.mine, locked: true, accepted: true }, theirs: { things: [], coins: 0, locked: true, accepted: false } })); }); } },
  dealask: { freeze: 900, run(f, at) { f.player('warrior', 12); at(100, () => { f.state.barterAsk = { from: 'Thanasimos', until: f.state.serverNow() + 24_000 }; f.bus.emit({ e: 'local:barterAsk' }); f.state.invite = { from: 'Isolde', until: f.state.serverNow() + 40_000 }; f.bus.emit({ e: 'local:invite' }); }); } },
  friends: { freeze: 1500, run(f, at, open) { f.player('warrior', 12); at(100, () => company(f)); at(250, () => open('KeyY')); at(400, () => { f.bus.emit({ e: 'local:whisper', name: 'Thanasimos', text: 'are you coming to the abbey?', out: false }); f.bus.emit({ e: 'local:whisper', name: 'Thanasimos', text: 'give me two minutes', out: true }); f.bus.emit({ e: 'local:chat', from: '', text: 'Isolde has come on.', ch: 'system' }); }); } },
  world: { freeze: 1500, run(f, at, open) { f.player('warrior', 12); at(100, () => company(f)); at(250, () => open('KeyY')); at(500, () => document.querySelectorAll<HTMLElement>('.win--friends .town__tab')[1]!.click()); } },
  /** My party on the maps: ?zoom= for the big land. The round map is seen on the last. */
  valemates: withMates(VALE_SCENES.vmap!, 'briarvale', 'drowned_abbey', [-210, -120]),
  landmates: withMates(LAND_SCENES.land!, 'continent', 'briarvale', [420, -260]),
  valemarks: withMarks(withMates(VALE_SCENES.vmap!, 'briarvale', 'drowned_abbey', [-210, -120]), 'briarvale'),
  landmarks: withMarks(withMates(LAND_SCENES.land!, 'continent', 'briarvale', [420, -260]), 'continent'),
  roundmarks: withMarks(withMates(VALE_SCENES.vmany!, 'briarvale', 'continent', [60, -90]), 'briarvale'),
  roundmates: withMates(VALE_SCENES.vmany!, 'briarvale', 'continent', [60, -90]),
  heapmates: { ...VALE_SCENES.vmap!, run(f, at, open) { VALE_SCENES.vmap!.run(f, at, open); scattered(f, 'briarvale', 'briarvale', [2, 3]); } },
  /** What only the owner has: Esc, "Developer". */
  devtools: { freeze: 1200, run(f, at, open) { f.player('warrior', 12); at(100, () => open('Escape')); at(400, () => [...document.querySelectorAll<HTMLElement>('.win--settings .btn')].find((b) => b.textContent === 'Developer')!.click()); } },
  page: { freeze: 900, run(f, at) { f.player('mage', 12); inside(f, 32, -8); at(200, () => f.bus.emit({ e: 'local:read', fixture: 'book_names' })); } },
};
