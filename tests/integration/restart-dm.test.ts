import type { DirectiveRecord } from '@frontier/shared/admin';
import type { DMDirective } from '@frontier/shared/dm';
import { describe, expect, it } from 'vitest';
import { start } from './adventure.ts';
import { boot, createDatabase, sleep, sql } from './support.ts';
import { FRONTIER, SANDBOX } from '@frontier/shared';

/** The promise of M6: what a person approves happens completely or not at all, also if the server dies in that moment. */
const ADMIN = 'a-token-for-tests-only-0123456789';
type Server = Awaited<ReturnType<typeof start>>;
const call = (s: Server, method: 'GET' | 'POST' | 'PUT', path: string, body?: unknown) => s.api.call(method, `/api/admin/${path}`, body, ADMIN);

/** One of everything that leaves a trace of its own. */
const WAR: DMDirective = {
  version: 1, summary: 'War on Stonewake.', tension: 'climax', reasoning: 'A test wants everything at once.',
  actions: [
    { type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'It is time.' },
    { type: 'spawn_siege_quest', node: 'stonewake', template: 'supply', title: 'Bread for the Wall', flavor: 'They are hungry.' },
    { type: 'build_stronghold', node: 'grimwatch' },
    { type: 'set_mob_affix', node: 'highmoor', affix: 'swift', days: 2 },
    { type: 'set_loot_modifier', node: 'millbrook', rarityBonus: 0.05, days: 2 },
    { type: 'publish_rumor', node: 'dawnhold', text: 'The bell has been oiled.' },
  ],
};

describe('restart: dungeon master', () => {
  it('kill -9 in the very moment a directive is approved: siege, quest, map, modifiers, rumor, status and audit, or nothing', async () => {
    const rounds = Number(process.env.APPROVE_ROUNDS || 5);
    let complete = 0;
    for (let round = 0; round < rounds; round++) {
      const db = await createDatabase(`approve${round}`);
      const env = { ADMIN_TOKEN: ADMIN };
      await (await boot(db, { zones: [SANDBOX, FRONTIER] })).close();
      await sql(db, "update nodes set tier = 1 where id = 'stonewake'");
      const s = await start(db, env);
      const { id } = (await call(s, 'POST', 'dm/run', {})).body as DirectiveRecord;
      expect((await call(s, 'PUT', `directives/${id}`, { revision: 1, directive: WAR })).body.violations).toEqual([]);
      const look = async (): Promise<any> => (await sql(db, `select (select status from dm_directives where id = $1) as status, (select count(*)::int from sieges where declared_by = 'dm:' || $1::text) as sieges,
        (select count(*)::int from siege_quests where source = 'dm') as quests, (select stronghold::int from nodes where id = 'grimwatch') as stronghold, (select count(*)::int from world_modifiers) as modifiers,
        (select count(*)::int from rumors) as rumors, (select count(*)::int from admin_audit where action = 'directive.approve') as audits, (select count(*)::int from dm_history) as remembered`, [id]))[0];
      const nothing = { status: 'PENDING_APPROVAL', sieges: 0, quests: 0, stronghold: 0, modifiers: 0, rumors: 0, audits: 0, remembered: 0 };
      const all = { status: 'APPROVED', sieges: 1, quests: 1, stronghold: 1, modifiers: 2, rumors: 1, audits: 1, remembered: 1 };
      expect(await look()).toEqual(nothing);

      // Nobody waits for this answer; the process dies somewhere around it. In the last round it does arrive, and an answer is a promise.
      const answer = call(s, 'POST', `directives/${id}/approve`, { revision: 2 }).then((a) => a.status, () => 0);
      const promised = round === rounds - 1 ? await answer : void (await sleep(4 + (round % 10) * 11));
      s.child.process.kill('SIGKILL');
      await s.child.exited;
      const after = await look();
      if (promised !== undefined) expect(promised).toBe(200);
      if (promised !== undefined || after.status === 'APPROVED') { expect(after).toEqual(all); complete++; } else expect(after).toEqual(nothing);

      // The next server agrees, and what is still open can still be approved.
      if (round < rounds - 2) continue;
      const back = await start(db, env);
      const now = (await call(back, 'GET', `directives/${id}`)).body as DirectiveRecord;
      expect(now).toMatchObject({ status: after.status, revision: 2 });
      expect((await call(back, 'GET', 'overview')).body.sieges).toHaveLength(after.sieges);
      if (now.status === 'PENDING_APPROVAL') expect((await call(back, 'POST', `directives/${id}/approve`, { revision: 2 })).status).toBe(200);
      expect(await look()).toEqual(all);
      back.child.process.kill('SIGKILL');
      await back.child.exited;
    }
    expect(complete).toBeGreaterThan(0);
    console.log(`kill -9 while a directive is approved, ${rounds} times: ${complete} stored completely, ${rounds - complete} not at all, 0 in between`);
  }, 900_000);
});
