import { BRIARVALE, ENEMIES, PEOPLE, SANDBOX, TALES, TOWN, endOf, goalOpen, isTaleReady, markOf, marksIn, type TaleId } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createBot } from '../../../tests/bots/client.ts';
import { diffTales, taleLogFrom } from '../src/db/tales.ts';
import { die } from '../src/sim/combat/death.ts';
import { createEnemy } from '../src/sim/entities.ts';
import { addEntity } from '../src/sim/zone.ts';
import { runningPieces, startPiece } from '../src/world/vale/pieces.ts';
import { SERVICE } from '../src/world/vale/pieces/service.ts';
import { answersTo, hasMark, isThereFor, setTale } from '../src/world/vale/tales.ts';
import { bootServer } from './helpers.ts';
import { play, type Played } from './realmPlay.ts';

/** Quests in which somebody has to make up their mind: only one of the ways can be gone, it is remembered, and people act on it. */
const ready = (id: TaleId, level = 3, classId: 'warrior' | 'mage' = 'warrior'): Played => { const g = play('briarvale', classId); g.p.level = level; const t = TALES[id]!; g.p.tales = { active: [], done: [...t.after] }; g.meet(t.giver); g.accept(id); return g; };

describe('goals of which one is enough', () => {
  const t = TALES['tale:wolves']!, at = (label: string): number => t.goals.findIndex((g) => g.label === label);
  it('close the others, and what was meant for those who went the other way', () => {
    const parts = t.goals.map(() => 0); parts[0] = 4; parts[1] = 1; parts[2] = 1;
    const home = t.goals.findIndex((g) => g.mark === 'home'), stays = t.goals.findIndex((g) => g.mark === 'stays'), walk = at('Walk her to Larkwell');
    expect([home, stays, walk].map((i) => goalOpen(t, parts, i))).toEqual([true, true, false]);
    const left = parts.map((n, i) => (i === stays ? 1 : n)), along = parts.map((n, i) => (i === home ? 1 : n));
    expect(isTaleReady(t, left)).toBe(true); expect(marksIn(t, left)).toEqual(['stays']);
    expect(isTaleReady(t, along)).toBe(false); expect(goalOpen(t, along, walk)).toBe(true); expect(goalOpen(t, along, stays)).toBe(false);
    expect(endOf(t, left).done).not.toBe(endOf(t, along).done);
  });
  it('are written down beside the quest, and read back; what no quest asks any more is dropped', () => {
    const log = { active: [], done: ['tale:wolves', markOf('tale:wolves', 'home')] };
    expect(taleLogFrom(diffTales(null, log).put)).toEqual(log);
    expect(taleLogFrom([{ tale_id: 'tale:wolves#gone', status: 'done', parts: null }])).toEqual({ active: [], done: [] });
  });
});

describe('carts stop here', () => {
  it.each([[0, 'home'], [1, 'stays']] as const)('way %i ends with "%s", and somebody is there because of it', (way, mark) => {
    const g = ready('tale:wolves');
    expect(isThereFor(g.p, PEOPLE.dog)).toBe(true); expect(isThereFor(g.p, PEOPLE.nine)).toBe(false);
    expect(g.fulfil('tale:wolves', way)).toBeNull();
    expect(hasMark(g.p, `tale:wolves#${mark}`), 'before it is handed in').toBe(true);
    g.meet('hobb'); g.handIn('tale:wolves');
    expect(g.p.tales.done).toEqual(expect.arrayContaining(['tale:wolves', `tale:wolves#${mark}`]));
    expect(isThereFor(g.p, PEOPLE.nine)).toBe(mark === 'home'); expect(isThereFor(g.p, PEOPLE.dog)).toBe(mark === 'stays');
    // Who is not there for me does not talk to me either.
    const gone = mark === 'home' ? 'dog' : 'nine', before = g.last('talk'); g.meet(gone); expect(g.last('talk')).toBe(before);
  }, 120_000);
  it('she goes with whoever asks her, at once, and comes home to the watch', () => {
    const g = ready('tale:wolves'); setTale(g.p, 'tale:wolves', 'active');
    const t = TALES['tale:wolves']!, home = t.goals.findIndex((x) => x.mark === 'home');
    g.p.tales = { ...g.p.tales, active: [{ id: t.id, parts: t.goals.map((x, i) => (i < 3 ? ('count' in x ? x.count : 1) : 0)) }] };
    const e = g.meet('dog');
    expect(g.last('talk')!.answers?.map((a) => a.say)).toEqual([t.goals[home]!, t.goals[home + 1]!].map((x) => (x.t === 'talk' ? x.say : '')));
    g.say({ t: 'answer', npc: e.id, tale: t.id, goal: home });
    expect(g.last('talk')!.text).toContain('round the stones'); expect(answersTo(g.p, 'dog')).toEqual([]);
    expect(g.zone.realm!.scenes).toHaveLength(1);
    // She is there for whoever she walks with, and not in two places.
    expect(isThereFor(g.p, PEOPLE.dog), 'on the way').toBe(true); expect(isThereFor(g.p, PEOPLE.nine), 'not there yet').toBe(false);
    // Said once is said.
    g.say({ t: 'answer', npc: e.id, tale: t.id, goal: home + 1 });
    expect(marksIn(t, g.wire(t.id)!.parts)).toEqual(['home']);
  }, 60_000);
});

describe('red sashes', () => {
  it.each([['tale:sashes', 'shirt', 'in'], ['tale:sashes', 'shirt', 'out'], ['tale:bones', 'cook', 'ladle'], ['tale:signal', 'nat', 'forty'], ['tale:signal', 'nat', 'out'], ['tale:orders', 'wilf', 'bag']] as const)('%s: the %s does not vanish at the word "%s", nor at the last blow, only when it is handed in', (id, who, mark) => {
    const g = ready(id, 8), x = TALES[id]!, k = x.goals.findIndex((o) => o.mark === mark), said = x.goals.map((o, i) => (i === k ? 1 : (o.stage ?? 0) < (x.goals[k]!.stage ?? 0) ? ('count' in o ? o.count : 1) : 0));
    g.p.tales = { ...g.p.tales, active: [{ id, parts: said }] };
    expect(hasMark(g.p, `${id}#${mark}`)).toBe(true); expect(isThereFor(g.p, PEOPLE[who])).toBe(true);
    g.p.tales = { ...g.p.tales, active: [{ id, parts: x.goals.map((o, i) => (said[i]! > 0 ? said[i]! : 'given' in o && o.given === mark ? ('count' in o ? o.count : 1) : 0)) }] };
    expect(isThereFor(g.p, PEOPLE[who]), 'he is there for what he does').toBe(true);
    g.p.tales = { active: [], done: [...g.p.tales.done, id, `${id}#${mark}`] };
    expect(isThereFor(g.p, PEOPLE[who])).toBe(false);
  });
  it('those who are shown the shirt get up and walk home, and leave behind what they had', () => {
    const g = ready('tale:sashes', 8), coins = g.p.inv.coins;
    expect(g.fulfil('tale:sashes', 0)).toBeNull();
    const walks = [...g.zone.npcs.values()].filter((e) => e.role === 'thing' && /^Redsash/.test(e.name));
    expect(walks.length).toBeGreaterThan(0);
    const from = walks.at(-1)!, d = Math.hypot(from.move.x - PEOPLE.vane.x, from.move.z - PEOPLE.vane.z);
    g.run(3000);
    expect(Math.hypot(from.move.x - PEOPLE.vane.x, from.move.z - PEOPLE.vane.z)).toBeLessThan(d - 5);
    g.run(9000);
    expect([...g.zone.npcs.values()].filter((e) => e.role === 'thing' && /^Redsash/.test(e.name))).toEqual([]);
    expect(g.p.inv.coins).toBeGreaterThan(coins);
    g.meet('vane'); g.handIn('tale:sashes');
    expect(hasMark(g.p, 'tale:sashes#in')).toBe(true); expect(isThereFor(g.p, PEOPLE.dab)).toBe(true); expect(isThereFor(g.p, PEOPLE.shirt)).toBe(false);
  }, 120_000);
  it('or it is finished the old way, and he goes home alone', () => {
    const g = ready('tale:sashes', 8);
    expect(g.fulfil('tale:sashes', 1)).toBeNull();
    g.meet('vane'); g.handIn('tale:sashes');
    expect(hasMark(g.p, 'tale:sashes#out')).toBe(true); expect(isThereFor(g.p, PEOPLE.dab)).toBe(true);
  }, 120_000);
});

describe('somebody with a name, met on the way', () => {
  it('counts when the quest comes afterwards, and only for whoever slew him', () => {
    const slay = (g: Played) => { g.go(172, 266); g.run(1000); let e = [...g.zone.enemies.values()].find((x) => x.def.id === 'greymaw' && x.state !== 'dead'); if (!e) addEntity(g.zone, e = createEnemy(g.zone.nextId(), ENEMIES.greymaw, 4, 172, 268, 0, 0, null, g.zone.collision)); e.credit.add(g.p.id); die(g.zone, e, g.p.id); g.run(300); };
    const take = (first: boolean) => { const g = play('briarvale', 'warrior'); g.p.level = 5; g.p.tales = { active: [], done: ['tale:snares'] }; if (first) slay(g); g.meet('jory'); g.accept('tale:greymaw'); return g; };
    const a = take(true); expect(a.wire('tale:greymaw')?.status).toBe('ready'); a.handIn('tale:greymaw'); expect(a.p.tales.done).toContain('tale:greymaw');
    const b = take(false); expect(b.wire('tale:greymaw')?.status).toBe('active'); slay(b); expect(b.wire('tale:greymaw')?.status).toBe('ready');
  }, 60_000);
});

describe('cut loose', () => {
  it.each([[0, 'loose'], [1, 'sack']] as const)('way %i ends with "%s": he sits on the dock, or he does not', (way, mark) => {
    const g = ready('tale:nets', 5);
    expect(isThereFor(g.p, PEOPLE.boot)).toBe(true); expect(isThereFor(g.p, PEOPLE.boots)).toBe(false);
    expect(g.fulfil('tale:nets', way)).toBeNull();
    // Taken along, he has his say first: whoever is gone has nobody's window open. Let go, he is off to the lake at once, for everybody to see.
    if (mark === 'sack') { expect(g.last('talk')!.text).toContain('moves the boot round'); expect(isThereFor(g.p, PEOPLE.boot), 'while one reads it').toBe(true); g.run(8000); }
    expect(isThereFor(g.p, PEOPLE.boot)).toBe(false);
    if (mark === 'loose') { const e = [...g.zone.npcs.values()].find((x) => x.wire?.d === 'bogling_boots' && !x.person); expect(e, 'he runs').toBeDefined(); }
    g.meet('hesk'); g.handIn('tale:nets'); expect(hasMark(g.p, `tale:nets#${mark}`)).toBe(true);
    expect(isThereFor(g.p, PEOPLE.boots)).toBe(mark === 'loose'); expect(isThereFor(g.p, PEOPLE.boot)).toBe(false);
  }, 120_000);
});

describe('one puff for a man', () => {
  const round = (g: Played) => [...g.zone.enemies.values()].filter((e) => (e.def.id === 'levyman' || e.def.id === 'levy_bow') && e.state !== 'dead' && Math.hypot(e.move.x - PEOPLE.nat.x, e.move.z - PEOPLE.nat.z) < 60).length, running = (g: Played) => [...g.zone.npcs.values()].filter((e) => e.role === 'thing' && /^Host /.test(e.name));
  it('forty, and the whole hill runs to tell somebody; nobody is paid for it, and they come back', () => {
    const g = ready('tale:signal', 7), before = round(g); expect(before).toBeGreaterThan(5);
    expect(g.fulfil('tale:signal', 1)).toBeNull();
    // It has begun with the last armful. Nobody dies of it.
    const xp = g.p.self.xp, level = g.p.level, lay = new Set([...g.zone.enemies.values()].filter((e) => e.state === 'dead').map((e) => e.id)); let most = 0, fell = 0;
    for (let k = 0; k < 40; k++) { g.run(250); most = Math.max(most, running(g).length); fell += [...g.zone.enemies.values()].filter((e) => e.state === 'dead' && !lay.has(e.id)).length; }
    expect(most, 'they run').toBeGreaterThan(4); expect(isThereFor(g.p, PEOPLE.nat), 'he is there for his own show').toBe(true); expect(fell).toBe(0); expect(round(g)).toBeLessThan(before / 2);
    expect(g.p.level).toBe(level); expect(g.p.self.xp).toBe(xp);
    g.run(12_000); expect(running(g)).toEqual([]);
    g.go(PEOPLE.vane.x + 1, PEOPLE.vane.z); g.run(110_000); expect(round(g), 'and are sent back up').toBeGreaterThan(before * 0.7);
    g.meet('vane'); g.handIn('tale:signal'); expect(isThereFor(g.p, PEOPLE.sweep)).toBe(true); expect(isThereFor(g.p, PEOPLE.nat)).toBe(false);
  }, 180_000);
  it('or it is put out, and he goes home past the graves', () => {
    const g = ready('tale:signal', 7);
    expect(g.fulfil('tale:signal', 0)).toBeNull(); g.meet('vane'); g.handIn('tale:signal');
    expect(isThereFor(g.p, PEOPLE.sweep)).toBe(false); expect(isThereFor(g.p, PEOPLE.nat)).toBe(false);
  }, 180_000);
});

describe('somebody pays them', () => {
  it.each([[0, 'bag'], [1, 'on']] as const)('way %i ends with "%s": he sits on it, or he goes on carrying and counts', (way, mark) => {
    const g = ready('tale:orders', 8);
    expect(g.fulfil('tale:orders', way)).toBeNull(); g.meet('hobb'); g.handIn('tale:orders');
    expect(hasMark(g.p, `tale:orders#${mark}`)).toBe(true);
    expect(isThereFor(g.p, PEOPLE.halfpenny)).toBe(mark === 'bag'); expect(isThereFor(g.p, PEOPLE.wilf)).toBe(mark === 'on');
  }, 180_000);
});

describe('lie down again', () => {
  const diners = (g: Played) => [...g.zone.npcs.values()].filter((e) => e.role === 'thing' && ['Somebody\'s Uncle', 'Nan, From the Mill', 'Nobody Knows'].includes(e.name) && [...runningPieces(g.zone)].some((r) => r.piece.id === 'piece:supper' && r.cast.has(e.id)));
  it('whoever bangs on the pot has them all in to supper, and they stay until nobody disturbs them any more', () => {
    const g = ready('tale:bones', 7, 'mage');
    const pot = [...g.zone.npcs.values()].find((e) => e.thing?.id === 'supper_pot')!;
    // By hand as far as the pot, so that one sees the table while it is still being fought for.
    const t = TALES['tale:bones']!, bang = t.goals.findIndex((x) => x.t === 'defend');
    g.p.tales = { ...g.p.tales, active: [{ id: t.id, parts: t.goals.map((x, i) => (i === 0 ? 5 : i === 1 || x.mark === 'supper' ? 1 : 0)) }] };
    g.go(pot.move.x + 0.8, pot.move.z); expect(goalOpen(t, g.wire(t.id)!.parts, bang)).toBe(true);
    g.say({ t: 'interact', id: pot.id }); g.run(pot.thing!.ms + 300);
    // The service may have begun when one came by; nothing new begins on top of supper.
    expect(runningPieces(g.zone).map((r) => r.piece.id)).toContain('piece:supper'); expect(diners(g)).toHaveLength(3);
    g.run(26_000);
    for (const e of diners(g)) expect(Math.hypot(e.move.x - PEOPLE.cook.x, e.move.z - PEOPLE.cook.z), e.name).toBeLessThan(8.5);
    g.run(14_000); expect(diners(g), 'nobody gets up while there is fighting').toHaveLength(3);
    for (let n = 0; n < 90 && g.wire(t.id)?.status !== 'ready'; n++) { for (const id of g.zone.realm!.scenes[0]?.foes ?? []) { const e = g.zone.enemies.get(id); if (e && e.state !== 'dead') { e.credit.add(g.p.id); die(g.zone, e, g.p.id); } } g.run(1000); }
    expect(g.wire(t.id)?.status).toBe('ready');
    g.run(40_000); expect(runningPieces(g.zone).map((r) => r.piece.id)).not.toContain('piece:supper');
    g.meet('cassian'); g.handIn('tale:bones'); expect(hasMark(g.p, 'tale:bones#supper')).toBe(true); expect(isThereFor(g.p, PEOPLE.cook)).toBe(true);
  }, 120_000);
  it('the evening service makes way for supper: one board, one crowd, and he shuts the book himself', () => {
    const g = ready('tale:bones', 7), pot = [...g.zone.npcs.values()].find((e) => e.thing?.id === 'supper_pot')!, t = TALES['tale:bones']!, on = (id: string) => runningPieces(g.zone).some((r) => r.piece.id === id);
    g.p.god = true;
    g.p.tales = { ...g.p.tales, active: [{ id: t.id, parts: t.goals.map((x, i) => (i === 0 ? 5 : i === 1 || x.mark === 'supper' ? 1 : 0)) }] };
    if (!on('piece:service')) startPiece(g.zone, SERVICE);
    g.go(pot.move.x + 0.8, pot.move.z); g.run(30_000); expect(on('piece:service')).toBe(true);
    g.say({ t: 'interact', id: pot.id }); g.run(pot.thing!.ms + 300); expect(on('piece:supper')).toBe(true);
    g.run(6000); expect(on('piece:service')).toBe(false); expect(on('piece:supper')).toBe(true);
  }, 120_000);
  it('or he is told that he can stop, and then he is not there any more', () => {
    const g = ready('tale:bones', 7);
    expect(g.fulfil('tale:bones', 1)).toBeNull(); expect(runningPieces(g.zone).map((r) => r.piece.id)).not.toContain('piece:supper');
    g.meet('cassian'); g.handIn('tale:bones'); expect(isThereFor(g.p, PEOPLE.cook)).toBe(false);
  }, 120_000);
});

describe('somebody with a name, met on the way', () => {
  it('counts when the quest comes afterwards, and only for whoever slew him', () => {
    const slay = (g: Played) => { g.go(172, 266); g.run(1000); let e = [...g.zone.enemies.values()].find((x) => x.def.id === 'greymaw' && x.state !== 'dead'); if (!e) addEntity(g.zone, e = createEnemy(g.zone.nextId(), ENEMIES.greymaw, 4, 172, 268, 0, 0, null, g.zone.collision)); e.credit.add(g.p.id); die(g.zone, e, g.p.id); g.run(300); };
    const take = (first: boolean) => { const g = play('briarvale', 'warrior'); g.p.level = 5; g.p.tales = { active: [], done: ['tale:snares'] }; if (first) slay(g); g.meet('jory'); g.accept('tale:greymaw'); return g; };
    const a = take(true); expect(a.wire('tale:greymaw')?.status).toBe('ready'); a.handIn('tale:greymaw'); expect(a.p.tales.done).toContain('tale:greymaw');
    const b = take(false); expect(b.wire('tale:greymaw')?.status).toBe('active'); slay(b); expect(b.wire('tale:greymaw')?.status).toBe('ready');
  }, 60_000);
});

describe('over a real connection', () => {
  it('the dog by the sergeant is seen by whoever brought her, and by nobody else', async () => {
    const s = await bootServer({ zones: [SANDBOX, BRIARVALE], startZone: 'briarvale', devCommands: true });
    try {
      const [a, b] = [await createBot({ url: s.url }), await createBot({ url: s.url })], sees = (x: typeof a): boolean => [...x.entities.values()].some((e) => e.n === 'Nine');
      for (const x of [a, b]) x.send({ t: 'dev', cmd: { k: 'teleport', x: TOWN.x + 2, z: TOWN.z - 8 } });
      a.send({ t: 'dev', cmd: { k: 'tale', id: 'tale:wolves', state: 'ready' } });
      await a.waitFor('the dog', () => sees(a), 10_000);
      expect(sees(b)).toBe(false);
      // And on the way there: whoever has said "Come on, then" sees her get up and come along.
      const walks = (x: typeof a) => [...x.entities.values()].find((e) => e.n === 'Somebody\'s Dog'), at = PEOPLE.dog, home = TALES['tale:wolves']!.goals.findIndex((g) => g.mark === 'home');
      b.send({ t: 'dev', cmd: { k: 'god', on: true } }); b.send({ t: 'dev', cmd: { k: 'tale', id: 'tale:wolves', state: 'active', parts: [4, 1, 1, 0, 0, 0] } });
      b.send({ t: 'dev', cmd: { k: 'teleport', x: at.x + 1.5, z: at.z } });
      await b.waitFor('her at the wagon', () => walks(b) !== undefined, 10_000);
      b.send({ t: 'answer', npc: walks(b)!.id, tale: 'tale:wolves', goal: home });
      await b.waitFor('the walk to begin', () => b.messages.some((m) => m.t === 'scene' && m.tale === 'tale:wolves' && m.text !== null), 15_000);
      await new Promise((r) => setTimeout(r, 1500));
      expect(walks(b), 'she is in sight on the way').toBeDefined();
      await a.close(); await b.close();
    } finally { await s.close(); }
  }, 60_000);
});
