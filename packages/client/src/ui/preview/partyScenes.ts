import { DUNGEONS, DUNGEON_IDS, dungeonZone, type ClassId, type WireDungeon } from '@frontier/shared';
import type { PartyMemberView } from '../../game/party/partyState.ts';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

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
  halldone: { freeze: 1500, run(f, at) { f.player('warrior', 13); inside(f, 0, -16); crew(f); at(200, () => { const was = f.state.dungeon!; f.state.dungeon = { ...was, endedAt: f.state.serverNow(), bosses: Object.fromEntries(Object.keys(was.bosses).map((b) => [b, 'down'])) } as WireDungeon; f.bus.emit({ e: 'local:dungeon', was }); }); } },
  friends: { freeze: 1500, run(f, at, open) { f.player('warrior', 12); at(100, () => company(f)); at(250, () => open('KeyY')); at(400, () => { f.bus.emit({ e: 'local:whisper', name: 'Thanasimos', text: 'are you coming to the abbey?', out: false }); f.bus.emit({ e: 'local:whisper', name: 'Thanasimos', text: 'give me two minutes', out: true }); f.bus.emit({ e: 'local:chat', from: '', text: 'Isolde has come on.', ch: 'system' }); }); } },
  world: { freeze: 1500, run(f, at, open) { f.player('warrior', 12); at(100, () => company(f)); at(250, () => open('KeyY')); at(500, () => document.querySelectorAll<HTMLElement>('.win--friends .town__tab')[1]!.click()); } },
  page: { freeze: 900, run(f, at) { f.player('mage', 12); inside(f, 32, -8); at(200, () => f.bus.emit({ e: 'local:read', fixture: 'book_names' })); } },
};
