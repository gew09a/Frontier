import type { DevCommand, ServerMsg } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { boot, createDatabase, createHero, freshName, play, sleep, until, type TestServer } from './support.ts';

/** Dev commands on a server where others play: for one account, and only about himself. */
let db: string;
beforeAll(async () => { db = await createDatabase('own_dev'); });
const errors = (b: Bot): string[] => b.messages.flatMap((m) => (m.t === 'notice' && m.kind === 'error' ? [m.text] : []));
const welcome = (b: Bot): Extract<ServerMsg, { t: 'welcome' }> => b.messages.find((m): m is Extract<ServerMsg, { t: 'welcome' }> => m.t === 'welcome')!;
const does = (b: Bot, cmd: DevCommand): void => b.send({ t: 'dev', cmd });
/** As it is online: nobody has dev commands, but whoever owns a character of this name. */
const online = (name: string, log?: (l: string) => void): Promise<TestServer> => boot(db, { devCommands: false, devCharacters: [name.toLowerCase()], ...(log ? { log } : {}) });

describe('dev commands of the owner alone', () => {
  it('give him level, gear and money, with every character of his account, and are written down', async () => {
    const lines: string[] = [], maker = await boot(db, { devCommands: false }), owner = await createHero(maker.api), alt = await maker.api.create(owner.token, freshName('Alt'), 'mage');
    await maker.close();
    const s = await online(owner.character.name, (l) => lines.push(l)), b = await play(s.url, owner);
    expect(welcome(b).dev).toBe(true);
    does(b, { k: 'ready', level: 20, stay: true });
    does(b, { k: 'giveSet', ilvl: 40, rarity: 'epic' });
    does(b, { k: 'coins', amount: 50_000 });
    await until('gear and money', () => { const inv = b.messages.filter((m) => m.t === 'inv').at(-1); return inv?.t === 'inv' && inv.inv.coins >= 50_000 && inv.inv.gear.chest?.rarity === 'epic'; });
    expect(lines.filter((l) => l.startsWith('[dev]'))).toEqual([`[dev] ${owner.character.name}: ready level=20 stay=true`, `[dev] ${owner.character.name}: giveSet ilvl=40 rarity=epic`, `[dev] ${owner.character.name}: coins amount=50000`]);
    await b.close();
    const c = await play(s.url, { token: owner.token, character: alt });
    expect(welcome(c).dev).toBe(true);
  });

  it('never reach the world the others play in', async () => {
    const maker = await boot(db, { devCommands: false }), owner = await createHero(maker.api);
    await maker.close();
    const s = await online(owner.character.name), b = await play(s.url, owner);
    const others: DevCommand[] = [{ k: 'resetZone' }, { k: 'clock', scale: 100 }, { k: 'advanceDays', days: 3 }, { k: 'town', do: 'raid' }, { k: 'hold', do: 'free' }, { k: 'scene', id: 'active_siege' }, { k: 'event' }, { k: 'kill', id: 1 }];
    for (const cmd of others) does(b, cmd);
    await until('a no to each', () => errors(b).filter((t) => t.startsWith('Not here')).length === others.length);
  });

  it('are nobody else\'s: not another account\'s, not for a name that looks like it, and the name cannot be had', async () => {
    const maker = await boot(db, { devCommands: false }), owner = await createHero(maker.api), other = await createHero(maker.api);
    await maker.close();
    const s = await online(owner.character.name), b = await play(s.url, other);
    expect('dev' in welcome(b)).toBe(false);
    does(b, { k: 'level', level: 50 });
    await until('the refusal', () => errors(b).some((t) => t.includes('disabled')));
    await sleep(150);
    expect(welcome(b).you.lvl ?? 1).toBe(1);
    expect(b.messages.some((m) => m.t === 'notice' && m.kind !== 'error' && m.text.includes('Level 50'))).toBe(false);
    // Not even once he who had it has deleted it.
    await expect(s.api.create(other.token, owner.character.name.toUpperCase(), 'mage')).rejects.toThrow(/taken/);
  });
});
