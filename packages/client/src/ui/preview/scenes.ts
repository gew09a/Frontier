import { emptyGear, type EnemyId, type GameEvent } from '@frontier/shared';
import type { ClientEntity } from '../../contracts.ts';
import type { Fake } from './fake.ts';
import { FRONTIER_SCENES } from './frontierScenes.ts';
import { FRONT_SCENES } from './frontScenes.ts';
import { MAP_SCENES } from './mapScenes.ts';
import { PARTY_SCENES } from './partyScenes.ts';
import { LAND_SCENES } from './landScenes.ts';
import { CRAFT_SCENES } from './craftScenes.ts';
import { GEAR_SCENES } from './gearScenes.ts';
import { SIEGE_SCENES } from './siegeScenes.ts';
import { TOWN_SCENES } from './townScenes.ts';
import { TALENT_SCENES } from './talentScenes.ts';
import { VALE_SCENES } from './valeScenes.ts';

/** `at` runs a step a while after mounting; `freeze` is when the picture should be taken. */
export interface Scene { ash?: number; freeze: number; /** Wait for this before it begins, and with the picture until that is true. */ before?: () => Promise<unknown>; done?: () => boolean; run(f: Fake, at: (ms: number, fn: () => void) => void, open: (code: string) => void): void }

const fight = (e: ClientEntity, on: ClientEntity, hp = 1) => { e.state = 'combat'; e.target = on.id; e.hp = Math.round(e.maxHp * hp); return e; };
const hit = (f: Fake, dst: ClientEntity, amt: number, o: Partial<Extract<GameEvent, { e: 'dmg' }>> = {}, src = f.state.me) =>
  f.bus.emit({ e: 'dmg', src: src.id, dst: dst.id, abil: null, amt, crit: false, school: 'physical', kind: 'direct', ...o });

const chatter = (f: Fake) => {
  f.bus.emit({ e: 'local:chat', from: '', text: 'Welcome to the Proving Field.', ch: 'system' });
  f.bus.emit({ e: 'local:chat', from: 'Brakka', text: 'pulling the cultist next, watch the bolt', ch: 'say' });
};
const gearUp = (f: Fake) => {
  f.dress([f.item('sword', 'rare', 5), f.item('sword', 'common', 1), f.item('plate', 'uncommon', 4), f.item('charm', 'epic', 6), f.item('ember', 'uncommon', 3), f.item('plate', 'rare', 5), f.item('charm', 'common', 2)], { ...emptyGear(), mainhand: f.item('sword', 'uncommon', 3), chest: f.item('plate', 'common', 2) });
};

export const SCENES: Record<string, Scene> = {
  ...FRONTIER_SCENES,
  ...LAND_SCENES,
  ...SIEGE_SCENES,
  ...VALE_SCENES,
  ...PARTY_SCENES,
  ...TOWN_SCENES,
  ...TALENT_SCENES,
  ...GEAR_SCENES,
  ...CRAFT_SCENES,
  ...FRONT_SCENES,
  ...MAP_SCENES,
  /** Nothing going on: how quiet is quiet? */
  idle: { freeze: 5200, run(f) {
    f.player('warrior', 1); f.state.self.combat = false; f.state.self.auto = false; f.state.self.res = 0;
    f.enemy('skirmisher', -5, -9); f.enemy('cultist', 6, -12); f.enemy('champion', 1, -20); f.enemy('brute', 10, -16);
    chatter(f);
  } },
  /** Tank on a slamming brute. */
  tank: { freeze: 1000, run(f, at) {
    f.player('warrior', 5); const me = f.state.me; me.hp = Math.round(me.maxHp * 0.72);
    f.aura(me, 'defensive_stance', 0, 0); f.aura(me, 'might', 600000, 82000, 99); f.aura(me, 'brute_daze', 1800, 1500, 99);
    const b = fight(f.enemy('brute', 1.6, -3), me, 0.58); f.target(b); f.cast(b, 'e_ground_slam', 0.1);
    f.ally('mage', 'Isolde', -5, 2.5, { hp: 120 });
    fight(f.enemy('skirmisher', -2.4, -2.4), me, 0.8);
    f.aura(b, 'taunted', 3500, 2600); f.cooldown('shield_slam', 3400); f.cooldown('taunt', 6900); f.state.self.res = 34;
    at(700, () => { hit(f, b, 28); hit(f, me, 21, {}, b); me.hp -= 21; });
    chatter(f);
  } },
  /** The Champion winds up Dread Bolt and Shield Bash is ready. */
  interrupt: { ash: 4, freeze: 900, run(f, at) {
    f.player('warrior', 6); const me = f.state.me; me.hp = Math.round(me.maxHp * 0.55);
    const c = fight(f.enemy('champion', 0.6, -3.4), me, 0.64); f.target(c); f.cast(c, 'e_dread_bolt', 0.25);
    const cu = fight(f.enemy('cultist', -5, -8), me, 0.9); f.cast(cu, 'e_ash_bolt', 0.3);
    f.aura(c, 'champion_enrage', 0, 0, c.id); f.cooldown('taunt', 4100); f.state.self.res = 71; f.aura(me, 'defensive_stance', 0, 0); f.aura(me, 'crippling_ash', 3000, 2500, cu.id);
    at(600, () => hit(f, c, 17, { kind: 'auto' }));
  } },
  interrupted: { ash: 4, freeze: 950, run(f, at) {
    f.player('mage', 6); const me = f.state.me; me.hp = Math.round(me.maxHp * 0.8); f.state.self.res = 66;
    const cu = fight(f.enemy('cultist', 1, -6), me, 0.5); f.target(cu); f.cast(cu, 'e_ash_bolt', 0.2); f.cast(me, 'firebolt', 0.1);
    at(620, () => { f.bus.emit({ e: 'castStop', src: cu.id, abil: 'e_ash_bolt', reason: 'interrupted', by: me.id }); cu.cast = null; f.ctx.intents.stopCast(); f.bus.emit({ e: 'castStop', src: me.id, abil: 'firebolt', reason: 'interrupted' }); });
  } },
  /** Mage half way through a Firebolt. */
  cast: { freeze: 800, run(f, at) {
    f.player('mage', 5); const me = f.state.me; f.state.self.res = 58;
    const t = fight(f.enemy('skirmisher', 1.4, -8), f.ally('warrior', 'Brakka', 0.2, -6.4, { hp: 190 }), 0.42); f.target(t); f.state.self.threat = 92;
    f.aura(t, 'frost_nova', 5000, 3400); f.aura(me, 'might', 600000, 102000);
    f.cast(me, 'firebolt', 0.15); f.cooldown('arcane_blast', 6300); f.cooldown('frost_nova', 11800); f.state.queued = 'firebolt';
    at(480, () => hit(f, t, 41, { school: 'fire' }));
  } },
  /** Eight at once. */
  pull: { ash: 0, freeze: 1500, run(f, at) {
    f.player('warrior', 5); const me = f.state.me; me.hp = Math.round(me.maxHp * 0.44); f.state.self.res = 88;
    const ally = f.ally('ranger', 'Wren', 4.4, 3.2, { hp: 90 });
    const at8: [EnemyId, number, number][] = [['skirmisher', -1.8, -1.6], ['skirmisher', 0.4, -2.2], ['skirmisher', 1.9, -1.4], ['cultist', -1.1, -6], ['cultist', 0.8, -6.6], ['brute', 2.5, -4], ['skirmisher', 3.7, 1.6], ['cinderling', -0.4, -3.4]];
    const es = at8.map(([d, x, z], i) => fight(f.enemy(d, x, z), i === 6 || i === 3 ? ally : me, 1 - (i % 5) * 0.17));
    f.target(es[1]!); f.cast(es[3]!, 'e_ash_bolt', 0.2); f.cast(es[4]!, 'e_ash_bolt', 0.0); f.cast(es[5]!, 'e_hurl_rock', 0.05);
    f.aura(es[0]!, 'frost_nova', 5000, 4000, 99); f.aura(es[2]!, 'shield_bash_stun', 2000, 1900);
    at(1150, () => { for (const i of [0, 1, 2, 7]) hit(f, es[i]!, 18 + i, { abil: 'cleave', crit: i === 1 }); });
  } },
  /** Everything lands at the same moment. */
  crits: { freeze: 1050, run(f, at) {
    f.player('ranger', 8); const me = f.state.me; f.state.self.res = 22;
    const t = fight(f.enemy('brute', 0.6, -6), f.ally('warrior', 'Brakka', -0.4, -4), 0.35); f.target(t); f.state.self.threat = 126;
    f.aura(t, 'poison_arrow', 9000, 5000);
    at(560, () => hit(f, t, 27)); at(660, () => hit(f, t, 9, { kind: 'dot', school: 'nature', abil: 'poison_arrow' }));
    at(760, () => hit(f, t, 143, { crit: true })); at(820, () => hit(f, t, 12, { kind: 'auto' })); at(880, () => hit(f, t, 61, { crit: true, school: 'nature' })); at(910, () => hit(f, t, 34));
    at(700, () => f.bus.emit({ e: 'heal', src: 99, dst: me.id, abil: null, amt: 46, over: 0, crit: false, kind: 'direct' }));
    at(800, () => { hit(f, me, 38, {}, t); me.hp -= 38; }); at(860, () => f.bus.emit({ e: 'heal', src: 99, dst: me.id, abil: null, amt: 8, over: 0, crit: false, kind: 'hot' }));
  } },
  /** DPS who pulled off the tank, nearly dead, standing in fire. */
  low: { ash: 6, freeze: 900, run(f, at) {
    f.player('mage', 5); const me = f.state.me; me.hp = Math.round(me.maxHp * 0.17); f.state.self.res = 9;
    const b = fight(f.enemy('brute', 1.2, -2.2), me, 0.3); f.target(b); f.ally('warrior', 'Brakka', -2, -3, { hp: 60 }); f.state.self.threat = 100;
    f.cast(b, 'e_ground_slam', 0.15);
    at(50, () => f.bus.emit({ e: 'tele', id: 1, src: b.id, abil: 'e_ground_slam', shape: { k: 'circle', r: 5.2 }, x: b.x, z: b.z, yaw: 0, start: f.now() - 300, end: f.now() + 1400 }));
    at(500, () => f.bus.emit({ e: 'local:castFail', abil: 'arcane_blast', reason: 'resource' }));
    f.aura(me, 'crippling_ash', 3000, 2600, 99);
  } },
  death: { ash: 5, freeze: 2200, run(f, at) {
    f.player('warrior', 4); const me = f.state.me; const c = fight(f.enemy('champion', 1, -3), me, 0.4); f.target(c); me.hp = 30;
    at(200, () => { hit(f, me, 54, { abil: 'e_sweeping_blade' }, c); me.hp = 0; me.state = 'dead'; f.state.self.combat = false; f.bus.emit({ e: 'death', id: me.id, by: c.id }); });
  } },
  loot: { freeze: 1100, run(f, at) {
    f.player('warrior', 5); gearUp(f); f.state.self.combat = false;
    const c = f.enemy('champion', 1.4, -2.6, { state: 'dead', hp: 0, lootable: true }); f.enemy('skirmisher', -3, -4, { state: 'dead', hp: 0, lootable: true }); f.target(c);
    at(250, () => f.bus.emit({ e: 'xp', amt: 320, reason: 'kill' }));
    at(300, () => f.bus.emit({ e: 'loot', items: [f.item('sword', 'epic', 7), f.item('charm', 'uncommon', 7)] }));
  } },
  toasts: { freeze: 900, run(f, at) {
    f.player('warrior', 5); gearUp(f); const e = fight(f.enemy('skirmisher', 1, -2.6), f.state.me, 0.6); f.target(e);
    at(150, () => f.bus.emit({ e: 'loot', items: [f.item('sword', 'rare', 6), f.item('ember', 'common', 2)] }));
  } },
  bags: { freeze: 700, run(f, at, open) {
    f.player('warrior', 5); gearUp(f); f.state.self.combat = false;
    f.enemy('skirmisher', -3, -8); at(100, () => { open('KeyC'); open('KeyB'); });
  } },
  settings: { freeze: 500, run(f, at, open) { f.player('warrior', 5); f.state.self.combat = false; at(100, () => open('Escape')); } },
  levelup: { freeze: 900, run(f, at) {
    f.player('mage', 3); f.state.self.combat = false; f.enemy('skirmisher', 3, -6, { state: 'dead', hp: 0, lootable: true });
    at(200, () => f.bus.emit({ e: 'level', id: f.state.me.id, lvl: 3 }));
  } },
  chat: { freeze: 800, run(f, at, open) {
    f.player('ranger', 1); f.state.self.combat = false; chatter(f); const e = f.enemy('champion', 1, -8);
    at(100, () => { f.bus.emit({ e: 'say', id: e.id, text: 'You will burn with the rest of them.' }); open('Enter'); });
  } },
  /** 25 fighters milling about and trading blows every frame: what the HUD costs at its worst. */
  crowd: { ash: 0, freeze: 6000, run(f, at) {
    f.player('warrior', 8); const me = f.state.me; f.state.self.res = 60;
    const kinds: EnemyId[] = ['skirmisher', 'cultist', 'brute', 'cinderling'];
    const es = Array.from({ length: 20 }, (_, i) => fight(f.enemy(kinds[i % 4]!, Math.cos(i * 2.4) * (2 + i * 0.45), -3 - Math.abs(Math.sin(i * 2.4)) * (2 + i * 0.5)), me));
    for (let i = 0; i < 5; i++) f.ally((['mage', 'ranger', 'warrior'] as const)[i % 3]!, ['Isolde', 'Wren', 'Brakka', 'Tamsin', 'Odo'][i]!, -4 + i * 2, 1 + (i % 2));
    f.target(es[0]!);
    let n = 0;
    const step = () => {
      n++;
      const t = f.now() / 1000;
      es.forEach((e, i) => { e.x += Math.cos(t * 1.3 + i) * 0.03; e.z += Math.sin(t * 1.7 + i) * 0.03; });
      if (n % 6 === 0) { const e = es[(n / 6) % 20]!; hit(f, e, 10 + (n % 50), { crit: n % 5 === 0, kind: n % 4 ? 'direct' : 'dot', abil: 'cleave' }); e.hp = e.hp < 30 ? e.maxHp : e.hp - 12; }
      if (n % 20 === 0) { const e = es[(n / 20) % 20]!; f.cast(e, e.def === 'cultist' ? 'e_ash_bolt' : 'e_ground_slam', 0); f.aura(e, 'poison_arrow', 9000, 9000); e.auras = e.auras.slice(-3); hit(f, me, 9, {}, e); me.hp = me.hp < 80 ? me.maxHp : me.hp - 9; }
      at(16, step);
    };
    step();
  } },
  /** Solo play from the start, looping: for trying things by hand. */
  play: { freeze: 0, run(f, at) {
    f.player('warrior', 5); gearUp(f); const me = f.state.me; const t = fight(f.enemy('cultist', 1.4, -3), me); f.target(t); fight(f.enemy('skirmisher', -1.6, -2.4), me);
    const loop = () => {
      f.cast(t, 'e_ash_bolt', 0); f.state.self.res = Math.min(100, f.state.self.res + 14);
      hit(f, t, 12 + Math.round(Math.random() * 30), { crit: Math.random() < 0.25 }); t.hp = t.hp < 20 ? t.maxHp : t.hp - 12;
      hit(f, me, 14, {}, t); me.hp = me.hp < 60 ? me.maxHp : me.hp - 14;
      at(2300, loop);
    };
    loop();
  } },
};
