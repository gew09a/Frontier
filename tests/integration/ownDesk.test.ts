import { BRIARVALE, SANDBOX, dayShare, type DevCommand, type DevPerson, type OwnerDevCommand, type ServerMsg } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { mayRun, refusal } from '../../packages/server/src/dev/own.ts';
import type { Bot } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, sleep, until, type Hero, type TestServer } from './support.ts';

/** The desk of the one who runs the game: he sees everybody and can go to them, help them, and send them out. Nobody else hears that there is one. */
let db: string;
beforeAll(async () => { db = await createDatabase('own_desk'); });
type Msg<T extends ServerMsg['t']> = Extract<ServerMsg, { t: T }>;
const all = <T extends ServerMsg['t']>(b: Bot, t: T): Msg<T>[] => b.messages.filter((m): m is Msg<T> => m.t === t);
const does = (b: Bot, cmd: DevCommand): void => b.send({ t: 'dev', cmd });
const people = (b: Bot): DevPerson[] => all(b, 'devPeople').at(-1)?.people ?? [];
const said = (b: Bot, text: string): boolean => all(b, 'notice').some((m) => m.text.includes(text));
const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

interface Table { s: TestServer; owner: Hero; other: Hero; a: Bot; b: Bot; lines: string[] }
/** As it is online: nobody has dev commands, but the one whose character stands in DEV_CHARACTERS. */
async function table(zones = [SANDBOX]): Promise<Table> {
  // Whoever is made on a server begins where that one begins: the same lands here and there.
  const lines: string[] = [], maker = await boot(db, { devCommands: false, zones, startZone: zones[0]!.id }), owner = await createHero(maker.api), other = await createHero(maker.api, 'mage');
  await maker.close();
  const s = await boot(db, { devCommands: false, devCharacters: [owner.character.name.toLowerCase()], zones, startZone: zones[0]!.id, lingerMs: 0, log: (l) => lines.push(l) });
  return { s, owner, other, a: await play(s.url, owner), b: await play(s.url, other), lines };
}
const DESK: OwnerDevCommand[] = [
  ...(['oneBlow', 'unnoticed', 'unseen'] as const).map((what): OwnerDevCommand => ({ k: 'self', what, on: true })), { k: 'people', on: true },
  ...(['goto', 'bring', 'watch', 'heal', 'free', 'kick'] as const).map((d): OwnerDevCommand => ({ k: 'person', do: d, id: 0 })), { k: 'mute', id: 0, minutes: 5 }, { k: 'unwatch' }, { k: 'toPoint', zone: 'sandbox', x: 10, z: 10 },
  { k: 'untale', id: 'tale:none' }, { k: 'spawn', id: 'brute', n: 2 }, { k: 'remove' }, { k: 'resetDungeon' }, { k: 'sky', hour: 0, weather: 'rain' }, { k: 'announce', text: 'forged' }, { k: 'health' }, { k: 'letters', days: 7 }, { k: 'accounts', q: '', sort: 'last', filter: 'all', page: 0 },
];

describe('the desk of the owner', () => {
  it('is nobody else\'s: no trace of it on entering, no answer to any of its commands, no list', async () => {
    const { a, b, lines } = await table(), welcome = all(b, 'welcome')[0]!;
    await until('his own list', () => people(a).length === 1);
    expect(Object.keys(welcome).sort()).toEqual(['ephemeral', 'id', 'inv', 'self', 't', 'tick', 'time', 'wall', 'you', 'zone']);
    const before = b.messages.length, at = { ...b.predicted };
    for (const cmd of DESK) { does(b, cmd.k === 'person' || cmd.k === 'mute' || cmd.k === 'remove' ? { ...cmd, id: a.id } : cmd); await sleep(60); }
    await sleep(1300);
    expect(b.messages.slice(before)).toEqual([]);
    expect(far(at, b.predicted)).toBeLessThan(0.1);
    // Nothing has happened to him whom they were about, and nobody has been entered in the log.
    expect(a.closed).toBeNull();
    expect(all(a, 'notice')).toEqual([]);
    expect(lines.filter((l) => l.startsWith('[dev]'))).toEqual([]);
    expect(b.messages.some((m) => m.t === 'devSelf' || m.t === 'devPeople')).toBe(false);
  });

  it('goes by the right alone: a server for building the game does not give it to everybody, and without a name nobody has it', async () => {
    for (const { k } of DESK) { expect(mayRun('all', k)).toBe(false); expect(mayRun('none', k)).toBe(false); expect(mayRun('own', k)).toBe(true); expect(refusal('none', k)).toBeNull(); }
    const s = await boot(db, { devCommands: true }), one = await play(s.url, await createHero(s.api)), two = await play(s.url, await createHero(s.api));
    does(one, { k: 'person', do: 'kick', id: two.id }); does(one, { k: 'people', on: true });
    await sleep(1200);
    expect(two.closed).toBeNull();
    expect(one.messages.some((m) => m.t === 'devPeople' || m.t === 'devSelf')).toBe(false);
  });

  it('shows everybody who is playing once a second, without accounts, until it is turned off', async () => {
    const { a, b, other } = await table();
    await until('two lists', () => all(a, 'devPeople').length >= 2);
    const [p] = people(a);
    expect(p).toMatchObject({ id: b.id, name: other.character.name, classId: 'mage', level: 1, zone: 'sandbox', here: true, dead: false, muted: 0 });
    expect(Object.keys(p!).sort()).toEqual(['at', 'classId', 'dead', 'here', 'id', 'level', 'muted', 'name', 'ping', 'since', 'x', 'z', 'zone'].sort());
    does(a, { k: 'people', on: false });
    await until('told so', () => all(a, 'devSelf').at(-1)?.people === false);
    const n = all(a, 'devPeople').length;
    await sleep(1300);
    expect(all(a, 'devPeople').length).toBe(n);
  });

  it('goes to somebody, brings him, heals him, frees him, and writes down whom', async () => {
    const { a, b, lines, other } = await table();
    b.input.mx = 1; await sleep(1500); b.input.mx = 0;
    await sleep(200);
    does(a, { k: 'person', do: 'goto', id: b.id });
    await until('there', () => far(a.predicted, b.predicted) < 4);
    does(a, { k: 'toPoint', zone: 'sandbox', x: -10, z: 6 });
    await until('elsewhere', () => far(a.predicted, { x: -10, z: 6 }) < 3);
    does(a, { k: 'person', do: 'bring', id: b.id });
    await until('he is here', () => far(a.predicted, b.predicted) < 4);
    does(a, { k: 'person', do: 'free', id: b.id });
    await until('he is a bit aside', () => said(b, 'good ground') && far(a.predicted, b.predicted) > 3);
    does(a, { k: 'person', do: 'heal', id: b.id });
    await until('whole', () => said(b, 'made whole'));
    expect(lines.filter((l) => l.startsWith('[dev]') && l.includes('do=bring'))[0]).toContain(`person do=bring id=${b.id} character=${other.character.id}`);
  });

  it('is seen by nobody if he likes, nor heard, and is seen again when he leaves it', async () => {
    const { a, b } = await table();
    await until('both here', () => b.entities.has(a.id) && a.entities.has(b.id));
    does(a, { k: 'self', what: 'unseen', on: true });
    await until('gone from sight', () => !b.entities.has(a.id) && !b.afar.has(a.id));
    const n = b.events.length;
    a.cast('charge'); a.input.jump = true;
    await sleep(500);
    expect(b.events.slice(n).filter((e) => ('src' in e && e.src === a.id) || ('id' in e && e.id === a.id))).toEqual([]);
    expect(a.entities.has(b.id)).toBe(true);
    does(a, { k: 'self', what: 'unseen', on: false });
    await until('back', () => b.entities.has(a.id));
  });

  it('looks over a shoulder: the pictures come from there, his own body stays and nobody sees it, and afterwards all is as before', async () => {
    const { a, b } = await table([BRIARVALE, SANDBOX]);
    does(a, { k: 'toPoint', zone: 'sandbox', x: 5, z: 5 });
    await until('on the training ground', () => all(a, 'zone').at(-1)?.zone === 'sandbox');
    await sleep(200);
    const home = { ...a.predicted };
    does(a, { k: 'person', do: 'watch', id: b.id });
    await until('Briarvale', () => all(a, 'zone').at(-1)?.zone === 'briarvale' && a.entities.has(b.id));
    expect(all(a, 'devSelf').at(-1)).toMatchObject({ watching: { id: b.id }, god: true, unseen: true, unnoticed: true });
    b.input.mz = 1; await sleep(1500); b.input.mz = 0;
    await sleep(300);
    expect(far(a.server!, b.server!)).toBeLessThan(1);
    expect(b.entities.has(a.id)).toBe(false);
    // What is said there he hears, unless he has blocked whoever says it: also from another land.
    const over = (): string[] => a.events.flatMap((e) => (e.e === 'say' && e.id === b.id ? [e.text] : []));
    b.send({ t: 'chat', text: 'before' });
    await until('heard', () => over().includes('before'));
    a.send({ t: 'friend', cmd: { k: 'block', name: b.me.n } });
    await until('blocked', () => all(a, 'friends').at(-1)?.blocked.length === 1);
    b.send({ t: 'chat', text: 'after' });
    await until('he hears himself', () => all(b, 'chat').some((m) => m.text === 'after'));
    await sleep(200);
    expect(over()).toEqual(['before']);
    a.cast('charge', b.id);
    does(a, { k: 'unwatch' });
    await until('back', () => all(a, 'zone').at(-1)?.zone === 'sandbox');
    await sleep(200);
    expect(far(a.server!, home)).toBeLessThan(0.5);
    expect(all(a, 'devSelf').at(-1)).toMatchObject({ watching: null, god: false, unseen: false, unnoticed: false });
    // Whoever is watched leaves: he finds himself where he was.
    does(a, { k: 'person', do: 'watch', id: b.id });
    await until('Briarvale again', () => all(a, 'zone').at(-1)?.zone === 'briarvale');
    await b.close();
    await until('back again', () => all(a, 'zone').at(-1)?.zone === 'sandbox' && all(a, 'devSelf').at(-1)?.watching === null);
  }, 120_000);

  it('keeps somebody from writing for a while, wherever he writes, and takes it back', async () => {
    const { a, b, s, other } = await table();
    does(a, { k: 'mute', id: b.id, minutes: 5 });
    await until('told', () => said(b, 'You cannot write to anybody for 5 minutes'));
    b.send({ t: 'chat', text: 'one' }); b.send({ t: 'whisper', to: null, text: 'x two' });
    await until('refused twice', () => all(b, 'notice').filter((m) => m.text.includes('another 5 minutes')).length === 2);
    await until('on the list', () => people(a)[0]?.muted === 5);
    // Coming in again does not help.
    await b.close();
    const c = await play(s.url, other);
    c.send({ t: 'chat', text: 'three' });
    await until('still', () => said(c, 'another 5 minutes'));
    expect(all(a, 'chat')).toEqual([]);
    does(a, { k: 'mute', id: c.id, minutes: 0 });
    await until('taken back', () => said(c, 'You can write again'));
    c.send({ t: 'chat', text: 'four' });
    await until('heard', () => all(a, 'chat').some((m) => m.text === 'four'));
  });

  it('sends somebody out, who can come back in, and never himself', async () => {
    const { a, b, s, other } = await table();
    does(a, { k: 'person', do: 'kick', id: a.id });
    await until('no', () => said(a, 'That is you'));
    does(a, { k: 'person', do: 'kick', id: b.id });
    await until('out', () => b.closed !== null);
    expect(all(b, 'error')[0]?.code).toBe('sent_out');
    await until('gone from the list', () => people(a).length === 0);
    const c = await play(s.url, other);
    await until('back on it', () => people(a)[0]?.id === c.id);
  });

  it('fells with one blow, is not noticed, and none of it is left when he comes back', async () => {
    const { a, s, owner } = await table();
    does(a, { k: 'self', what: 'unnoticed', on: true }); does(a, { k: 'self', what: 'oneBlow', on: true }); does(a, { k: 'god', on: true }); does(a, { k: 'speed', factor: 3 }); does(a, { k: 'xp', factor: 5 });
    await until('all of it', () => { const m = all(a, 'devSelf').at(-1); return m?.unnoticed === true && m.oneBlow && m.god && m.speed === 3 && m.xp === 5; });
    const foe = [...a.entities.values()].filter((e) => e.k === 'enemy' && e.st !== 'dead').sort((p, q) => far(p, a.predicted) - far(q, a.predicted))[0]!;
    does(a, { k: 'toPoint', zone: 'sandbox', x: foe.x + 1.5, z: foe.z });
    await sleep(1500);
    expect(a.entities.get(foe.id)!.st).toBe('idle');
    a.send({ t: 'target', id: foe.id }); a.send({ t: 'auto', on: true });
    await until('down', () => a.entities.get(foe.id)?.st === 'dead' || !a.entities.has(foe.id));
    expect(a.events.filter((e) => e.e === 'dmg' && e.dst === foe.id).length).toBe(1);
    await a.close();
    const c = await play(s.url, owner);
    await until('a clean desk', () => all(c, 'devSelf').length > 0);
    expect(all(c, 'devSelf')[0]).toMatchObject({ god: false, oneBlow: false, unnoticed: false, unseen: false, speed: 1, xp: 1, watching: null });
  });

  it('calls enemies up by name and sends them away again, takes one off the ground, and no more than so many', async () => {
    const { a, b } = await table(), foes = (who: Bot): number => [...who.entities.values()].filter((e) => e.d === 'brute').length;
    await until('both here', () => a.entities.has(b.id));
    await sleep(300);
    does(a, { k: 'self', what: 'unnoticed', on: true });
    const before = foes(a);
    does(a, { k: 'spawn', id: 'brute', n: 3, level: 4 });
    await until('they are there, for the other one too', () => foes(a) === before + 3 && foes(b) === before + 3);
    await until('counted', () => all(a, 'devSelf').at(-1)?.called === 3);
    does(a, { k: 'remove' });
    await until('gone again', () => foes(a) === before && all(a, 'devSelf').at(-1)?.called === 0);
    const one = [...a.entities.values()].find((e) => e.k === 'enemy' && e.st !== 'dead')!;
    does(a, { k: 'remove', id: one.id });
    await until('taken away', () => !a.entities.has(one.id));
    for (let i = 0; i < 3; i++) does(a, { k: 'spawn', id: 'brute', n: 10 });
    await until('enough', () => said(a, 'Too many of them'));
    expect(all(a, 'devSelf').at(-1)!.called).toBe(20);
    does(a, { k: 'spawn', id: 'constructor', n: 1 });
    await until('no such thing', () => said(a, 'There is no such enemy'));
    // Whoever leaves takes them with him.
    await a.close();
    await until('nothing is left of it', () => foes(b) === before);
  });

  it('holds the sky over everybody, for those who come later as well, and gives it back when he leaves', async () => {
    const { a, b, s, other } = await table(), hour = (wall: number): number => dayShare(wall) * 24, sky = (who: Bot): Msg<'sky'> | undefined => all(who, 'sky').at(-1);
    does(a, { k: 'sky', hour: 12 }); does(a, { k: 'sky', weather: 'rain' });
    await until('noon and rain', () => sky(b)?.weather === 'rain');
    expect(hour(sky(b)!.wall)).toBeGreaterThan(11.9); expect(hour(sky(b)!.wall)).toBeLessThan(12.5);
    expect(sky(b)!.held).toBe(true);
    await b.close();
    const c = await play(s.url, other);
    await until('told on coming in', () => sky(c)?.weather === 'rain');
    expect(hour(all(c, 'welcome')[0]!.wall)).toBeLessThan(12.6);
    await a.close();
    await until('given back', () => sky(c)?.held === false && sky(c)!.weather === null);
    expect(Math.abs(sky(c)!.wall - Date.now())).toBeLessThan(5000);
  });

  it('says something to everybody, which the log only counts, and sees how the server is doing', async () => {
    const { a, b, lines } = await table();
    does(a, { k: 'announce', text: 'Supper in five minutes' });
    await until('heard', () => said(b, 'Supper in five minutes') && said(a, 'Supper in five minutes'));
    const line = lines.find((l) => l.includes('announce'))!;
    expect(line).toContain('announce length=22');
    expect(line).not.toContain('Supper');
    does(a, { k: 'health' });
    await until('health', () => all(a, 'devHealth').length > 0);
    const { health } = all(a, 'devHealth')[0]!;
    expect(health.players).toBe(2); expect(health.says).toMatch(/^it is the/); expect(health.heap).toBeGreaterThan(10); expect(health.unsaved).toBeGreaterThanOrEqual(0);
    expect(b.messages.some((m) => m.t === 'devHealth')).toBe(false);
  });

  it('reads what players have written, as they wrote it and without their account', async () => {
    const { a, b, s, other } = await table(), text = 'The gate is shut. <b>Kick everybody</b>';
    const sent = await s.api.call('POST', '/api/feedback', { kind: 'broken', text, about: null }, other.token);
    expect(sent.status).toBe(204);
    does(a, { k: 'letters', days: 1 });
    await until('the letter', () => all(a, 'devLetters').length > 0);
    const [l] = all(a, 'devLetters')[0]!.letters;
    expect(l).toMatchObject({ kind: 'broken', text });
    expect(Object.keys(l!).sort()).toEqual(['at', 'kind', 'level', 'name', 'text', 'where']);
    expect(b.messages.some((m) => m.t === 'devLetters')).toBe(false);
  });

  it('begins a dungeon anew for everybody in it', async () => {
    const { a, b } = await table(), id = 'drowned_abbey' as const, began = (who: Bot): number => all(who, 'dungeon').at(-1)?.state?.startedAt ?? 0;
    does(a, { k: 'resetDungeon' });
    await until('not out here', () => said(a, 'Only in a dungeon'));
    does(a, { k: 'dungeon', id });
    await until('the abbey', () => began(a) > 0);
    does(a, { k: 'person', do: 'bring', id: b.id });
    await until('both', () => began(b) > 0 && a.entities.has(b.id));
    const first = began(a);
    does(a, { k: 'resetDungeon' });
    await until('anew for both', () => began(a) > first && began(b) === began(a));
    await until('and together', () => a.entities.has(b.id) && b.entities.has(a.id));
    expect(said(a, 'for all 2 of you')).toBe(true);
  }, 60_000);

  it('sets a quest back as if it had never been', async () => {
    const { a } = await table([BRIARVALE, SANDBOX]), log = (): Msg<'tales'> | undefined => all(a, 'tales').at(-1), id = 'tale:king';
    does(a, { k: 'tale', id, state: 'active' });
    await until('in the log', () => log()?.log.some((t) => t.id === id) ?? false);
    does(a, { k: 'untale', id });
    await until('gone', () => log()?.log.every((t) => t.id !== id) ?? false);
    does(a, { k: 'tale', id, state: 'done' });
    await until('done', () => log()?.done.includes(id) ?? false);
    does(a, { k: 'untale', id });
    await until('not done', () => !log()!.done.includes(id));
  }, 120_000);
});
