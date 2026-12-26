import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { NODES, nodePoints, type NodeId } from '@frontier/shared';
import type { AdminOverview, DirectiveRecord } from '@frontier/shared/admin';
import type { DMDirective } from '@frontier/shared/dm';
import { dev, newPlayer, node, setNode, travel } from './frontier.ts';
import { read, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/**
 * The human gate, on a real server with its database and the scripted DM: a player is in the world,
 * a game master sits at the dashboard, and nothing the DM wants happens before somebody says yes.
 */
const TOKEN = `e2e-${randomUUID()}`;
/** What a model might write to take over the game master's browser, or a player's. */
const EVIL = '<img src=x onerror="window.__xss=1"><b>Smoke</b> over the Ford.';

let game: PersistentGame, player: Page, desk: Page;
let errors: string[];
const before = { ...process.env };

test.beforeAll(async ({ browser }) => {
  // Nothing by itself, and never a model that costs money, whatever this machine is set up for.
  Object.assign(process.env, { ADMIN_TOKEN: TOKEN, DM_EVERY_DAYS: '0' });
  delete process.env.OPENAI_API_KEY;
  game = await startPersistentGame();
  player = await open(browser);
  desk = await open(browser);
  errors = watchErrors(player);
  desk.on('pageerror', (e) => errors.push(e.stack ?? e.message));
  await newPlayer(player, 'gm.e2e', 'Tamsin', 'Warrior');
  await dev(player, { k: 'god', on: true });
});
test.afterAll(async () => {
  await player?.close(); await desk?.close(); await game?.close();
  for (const k of ['ADMIN_TOKEN', 'DM_EVERY_DAYS', 'OPENAI_API_KEY']) if (before[k] === undefined) delete process.env[k]; else process.env[k] = before[k];
});

const open = async (browser: Browser): Promise<Page> => (await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 800 } })).newPage();
const api = async <T>(path: string, init: { method?: string; data?: unknown; token?: string } = {}): Promise<{ status: number; body: T }> => {
  const res = await desk.request.fetch(`/api/admin${path}`, { method: init.method ?? 'GET', headers: { authorization: `Bearer ${init.token ?? TOKEN}` }, ...(init.data ? { data: init.data } : {}) });
  return { status: res.status(), body: await res.json() as T };
};
/** Everything a directive could change, as the server and as the running game see it. */
const world = async () => {
  const o = (await api<AdminOverview>('/overview')).body;
  return { nodes: o.nodes.map((n) => [n.id, n.owner, n.tier, n.stronghold, n.ruined]), sieges: o.sieges.map((s) => [s.node, s.intensity]), modifiers: o.modifiers.map((m) => m.id) };
};
const seenInGame = () => read(player, (d) => ({ nodes: Object.values(d.world!.nodes).map((n) => [n.id, n.owner, n.tier, n.stronghold]), modifiers: d.modifiers.map((m) => m.id), siege: d.siege?.node ?? null }));
const pending = async () => (await api<{ directives: DirectiveRecord[] }>('/directives?status=PENDING_APPROVAL')).body.directives;
const shoot = async (p: Page, name: string): Promise<void> => { await p.waitForTimeout(250); await p.screenshot({ path: `tests/e2e/screenshots/${name}.png` }); };
const enter = (p: Page) => p.goto(`/admin.html#token=${encodeURIComponent(TOKEN)}`);

const askTheDm = async (): Promise<DirectiveRecord> => {
  const had = (await pending()).map((r) => r.id);
  await desk.getByRole('button', { name: 'Ask the DM now' }).click();
  await expect.poll(async () => (await pending()).filter((r) => !had.includes(r.id)).length).toBe(1);
  await expect(desk.locator('.inbox .de__sum')).toBeVisible();
  return (await pending()).find((r) => !had.includes(r.id))!;
};
/** Replace the proposal by hand, through the JSON tab of the real editor. */
const write = async (d: DMDirective): Promise<void> => {
  await desk.locator('.bar').getByRole('button', { name: 'Edit' }).click();
  await desk.getByRole('radio', { name: 'JSON' }).check({ force: true });
  await desk.getByLabel('Directive as JSON').fill(JSON.stringify(d, null, 2));
};
const save = async () => { await desk.getByRole('button', { name: 'Save', exact: true }).click(); await expect(desk.locator('.inbox')).toBeVisible(); };
const plan = (o: Partial<DMDirective>): DMDirective => ({ version: 1, summary: 'The enemy digs in at Ashen Ford.', tension: 'rising', reasoning: 'A test of the gate.', actions: [], ...o });

test.describe.serial('M6 the human gate', () => {
  test('opens for the right token only, and forgets it in the address bar', async () => {
    await desk.goto('/admin.html');
    await desk.getByLabel('Admin token').fill('certainly-not-the-right-token');
    await desk.keyboard.press('Enter');
    await expect(desk.locator('.fl__n')).toContainText('does not accept this token');
    expect(await desk.evaluate(() => sessionStorage.length)).toBe(0);
    await shoot(desk, 'm6-bad-token');
    await enter(desk);
    await expect(desk.getByRole('heading', { name: 'Nothing is waiting' })).toBeVisible();
    expect(desk.url()).toBe(`${BASE_URL}/admin.html`);
    expect(await desk.getByText('AI model is not available').count()).toBe(1);
  });

  test('asked for a proposal, the DM makes one, and the world stays as it is', async () => {
    const [was, saw] = [await world(), await seenInGame()];
    const r = await askTheDm();
    expect(r).toMatchObject({ status: 'PENDING_APPROVAL', provider: 'mock', trigger: 'manual', revision: 1 });
    await expect(desk.locator('.inbox .de__sum')).toHaveText(r.directive.summary);
    await expect(desk.locator('.inbox .ch')).toHaveCount(r.diff.length);
    await shoot(desk, 'm6-inbox');
    await player.waitForTimeout(1500);
    expect(await world()).toEqual(was);
    expect(await seenInGame()).toEqual(saw);
    expect(await player.locator('.rumor:visible').count()).toBe(0);
  });

  test('is edited with help: errors point at their line, the preview follows, and markup stays text', async () => {
    const was = await world();
    const good = plan({ actions: [{ type: 'build_stronghold', node: 'ashen_ford' }, { type: 'set_mob_affix', node: 'stonewake', affix: 'burning', days: 2 }, { type: 'publish_rumor', node: 'ashen_ford', text: EVIL }] });
    await write({ ...good, actions: [good.actions[0]!, { ...good.actions[1], days: 40 } as never, good.actions[2]!] });
    const line = JSON.stringify(good, null, 2).split('\n').findIndex((l) => l.includes('"days"')) + 1;
    await expect(desk.locator('.js__e li')).toHaveCount(1);
    await expect(desk.locator('.js__e li')).toContainText('actions[1].days');
    await expect(desk.locator('.js__n .is-bad')).toHaveText(String(line));
    await expect(desk.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await desk.getByLabel('Directive as JSON').fill(JSON.stringify(good, null, 2));
    await expect(desk.locator('.ed__state')).toContainText('no objection');

    // The same draft as a form, with one more change made there.
    await desk.getByRole('radio', { name: 'Form' }).check({ force: true });
    await expect(desk.locator('.ac')).toHaveCount(3);
    await desk.locator('.form').getByRole('radio', { name: 'Climax' }).check({ force: true });
    await expect(desk.locator('.ed__cmp mark', { hasText: 'climax' })).toBeVisible();
    await expect(desk.locator('.ed__state')).toContainText('no objection');
    await shoot(desk, 'm6-editor');
    await save();

    const [r] = await pending();
    expect(r).toMatchObject({ revision: 2, directive: { ...good, tension: 'climax' } });
    await expect(desk.locator('.inbox .de__sheet')).toContainText('<img src=x onerror=');
    // The same decision as data, without opening the editor: the world before and after, the DM's draft and ours.
    await desk.locator('.inbox').getByRole('radio', { name: 'JSON' }).check({ force: true });
    const [facts, texts] = [desk.locator('.inbox .js__pair .df').nth(0), desk.locator('.inbox .js__pair .df').nth(1)];
    await expect(facts).toContainText('"nodes.ashen_ford.stronghold": 0');
    await expect(facts).toContainText('"nodes.ashen_ford.stronghold": 1');
    await expect(texts).toContainText('What the DM wrote');
    await expect(texts).toContainText('"tension": "climax"');
    await shoot(desk, 'm6-json');
    await desk.locator('.inbox').getByRole('radio', { name: 'In words' }).check({ force: true });
    await expect(desk.locator('.inbox .js__pair')).toBeHidden();
    expect(await desk.locator('#desk img, #desk b:has-text("Smoke")').count()).toBe(0);
    expect(await desk.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();
    expect(await world()).toEqual(was);
  });

  test('approved, it happens in the running game, and only then', async () => {
    const home = nodePoints('dawnhold').respawn;
    await travel(player, home.x, home.z);
    await expect.poll(() => read(player, (d) => d.player!.combat), { timeout: 30_000 }).toBe(false);
    await desk.locator('.bar').getByRole('button', { name: 'Approve' }).click();
    const dialog = desk.getByRole('dialog');
    await expect(dialog).toContainText('This cannot be taken back');
    await expect(dialog).toContainText('builds an Outpost at Ashen Ford');
    // Whoever is still holding Enter goes back instead of ahead.
    await expect(dialog.getByRole('button', { name: 'Go back' })).toBeFocused();
    await shoot(desk, 'm6-confirm');
    expect((await node(player, 'ashen_ford')).stronghold).toBe(0);
    await dialog.getByLabel('Note (optional)').fill('Good evening for it.');
    await dialog.getByRole('button', { name: 'Approve and apply' }).click();
    await expect(desk.getByRole('heading', { name: 'Nothing is waiting' })).toBeVisible();

    await expect.poll(async () => (await node(player, 'ashen_ford')).stronghold).toBe(1);
    expect((await node(player, 'ashen_ford')).owner).toBe('ai');
    await expect.poll(() => read(player, (d) => d.modifiers.map((m) => m.id))).toContain('affix:stonewake');
    await expect(player.locator('.rumor')).toBeVisible();
    await expect(player.locator('.rumor__t')).toHaveText(EVIL);
    // Right away: it is only there as long as it takes to read.
    await shoot(player, 'm6-game-rumor');
    // It has a card of its own; the chat log is for people.
    await expect(player.locator('.chat')).not.toContainText('<img src=x');
    expect(await player.locator('.rumor img, .chat img').count()).toBe(0);
    expect(await player.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();

    // The enemies near Stonewake have changed, and it shows.
    await findAffixed('stonewake', 'burning');
    await player.evaluate(() => { const d = window.__GAME_DEBUG__!, e = d.entities.filter((x) => x.hostile && x.meta.affix === 'burning' && x.state !== 'dead').sort((a, b) => a.distance - b.distance)[0]!; d.setTarget(e.id); d.look(Math.atan2(e.x - d.player!.x, e.z - d.player!.z)); });
    await expect(player.locator('.np__affix:visible').first()).toBeVisible();
    await expect(player.locator('.uf--target .uf__title')).toHaveText('Burning');
    await snap(player, 'm6-game-affix');
  });

  test('rejected, it leaves the world alone and is remembered with its reason', async () => {
    const was = await world();
    const r = await askTheDm();
    await desk.locator('.bar').getByRole('button', { name: 'Reject' }).click();
    const dialog = desk.getByRole('dialog');
    await expect(dialog).toContainText('Don\'t write player names here.');
    await dialog.getByRole('button', { name: 'Reject' }).click();
    await expect(dialog).toContainText('Please write a few words');
    await dialog.getByRole('button', { name: 'Too soon' }).click();
    await dialog.getByRole('button', { name: 'Reject' }).click();
    await expect(desk.getByRole('heading', { name: 'Nothing is waiting' })).toBeVisible();
    expect((await api<DirectiveRecord>(`/directives/${r.id}`)).body).toMatchObject({ status: 'REJECTED', note: 'Too soon.' });
    expect(await world()).toEqual(was);
    await desk.getByRole('button', { name: 'History' }).click();
    await expect(desk.locator('.rec > li')).toHaveCount(2);
    await expect(desk.locator('.rec > li').first()).toContainText('Too soon.');
    await expect(desk.locator('.rec > li').nth(1)).toContainText('Good evening for it.');
    await desk.locator('.rec summary').nth(1).click();
    await shoot(desk, 'm6-history');
    await desk.getByRole('button', { name: 'Audit log' }).click();
    await expect(desk.locator('.rec code').filter({ hasText: 'directive.approve' })).toHaveCount(1);
    await desk.getByRole('button', { name: 'Inbox' }).click();
  });

  test('seven days after a rejection there is no new stronghold anywhere, nor when the enemy is ready for one', async () => {
    const overview = async () => (await api<AdminOverview>('/overview')).body;
    const { nodes: was, day } = await overview(), level = (id: NodeId) => was.find((n) => n.id === id)!.stronghold;
    const after = async (days: number) => {
      await dev(player, { k: 'advanceDays', days: 7 });
      await expect.poll(async () => (await overview()).day).toBeGreaterThan(day + days - 0.1);
      const { nodes, sieges } = await overview();
      console.log(`    after ${days} days: ${nodes.filter((n) => n.owner !== 'player').map((n) => `${n.id} level ${n.stronghold}, growth ${n.growth ?? 0}, pressure ${n.pressure}`).join('; ')}`);
      for (const n of nodes) expect(n.stronghold, `${NODES[n.id].name}, ${days} days in which nobody approved anything`).toBeLessThanOrEqual(level(n.id));
      expect(sieges).toEqual([]);
      expect((await seenInGame()).nodes).toEqual(nodes.map((n) => [n.id, n.owner, n.tier, n.stronghold]));
      return nodes;
    };
    await after(7);
    await after(14);
    await after(21);
    // They have gathered all they need for one by now, and still wait for a yes.
    expect((await after(28)).filter((n) => n.stronghold === 0 && n.pressure >= 100).length).toBeGreaterThan(0);
  });

  test('two game masters cannot overrule each other by accident', async ({ browser }) => {
    const was = await world();
    const r = await askTheDm();
    const other = await open(browser);
    await enter(other);
    await expect(other.locator('.inbox .de__sum')).toHaveText(r.directive.summary);
    // The first one changes it, and the second still has the old version in front of them.
    const changed = await api<DirectiveRecord>(`/directives/${r.id}`, { method: 'PUT', data: { revision: 1, directive: plan({ summary: 'Something else entirely.', actions: [{ type: 'build_stronghold', node: 'grimwatch' }] }) } });
    expect(changed.status).toBe(200);
    await other.locator('.bar').getByRole('button', { name: 'Approve' }).click();
    await expect(other.locator('.de__notice')).toContainText('Someone changed this while you were reading');
    await expect(other.locator('.de__notice')).toContainText('Something else entirely.');
    await expect(other.getByRole('dialog')).toHaveCount(0);
    await shoot(other, 'm6-stale');
    expect((await api(`/directives/${r.id}/approve`, { method: 'POST', data: { revision: 1 } })).status).toBe(409);
    expect(await world()).toEqual(was);
    await other.close();
  });

  test('when the world moves on, the guardrails stand in the way', async () => {
    await expect(desk.locator('.inbox .de__sum')).toHaveText('Something else entirely.');
    const [r] = await pending();
    expect(r!.violations).toEqual([]);
    // Players settle where the DM wanted to build.
    await setNode(player, 'grimwatch', { owner: 'player', tier: 1 });
    await expect(desk.locator('.de__notice')).toContainText(/The world has moved|Someone changed/);
    await expect(desk.locator('.inbox .box.is-stop')).toContainText('Grimwatch');
    await expect(desk.locator('.bar').getByRole('button', { name: 'Approve' })).toBeDisabled();
    await shoot(desk, 'm6-blocked');
    const no = await api<{ error: { code: string } }>(`/directives/${r!.id}/approve`, { method: 'POST', data: { revision: r!.revision } });
    expect([no.status, no.body.error.code]).toEqual([422, 'violations']);
    expect((await node(player, 'grimwatch')).owner).toBe('player');
    // One click takes the impossible part out.
    await desk.getByRole('button', { name: 'Edit without it' }).click();
    await expect(desk.locator('.ac')).toHaveCount(0);
    await expect(desk.locator('.ed__state')).toContainText('no objection');
    await save();
    await expect(desk.locator('.inbox .box.is-stop')).toHaveCount(0);
  });

  test('works on a phone, and the direct controls keep their distance', async () => {
    await desk.setViewportSize({ width: 390, height: 844 });
    await expect(desk.locator('.bar').getByRole('button', { name: 'Approve' })).toBeInViewport();
    expect(await desk.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await shoot(desk, 'm6-phone');
    await desk.setViewportSize({ width: 1280, height: 1100 });
    await expect(desk.locator('.inbox .b--ember')).toHaveCount(0);
    await desk.getByRole('button', { name: 'World', exact: true }).click();
    await expect(desk.locator('.tb tbody tr')).toHaveCount(Object.keys(NODES).length);
    const day = (await api<AdminOverview>('/overview')).body.day;
    await desk.getByLabel('Skip ahead, in game days').fill('0.5');
    await desk.getByRole('button', { name: 'Skip ahead', exact: true }).click();
    await desk.getByRole('dialog').getByRole('button', { name: 'Skip ahead' }).click();
    await expect.poll(async () => (await api<AdminOverview>('/overview')).body.day).toBeGreaterThan(day + 0.49);
    await shoot(desk, 'm6-world');
    expect(errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e))).toEqual([]);
  });
});

/** Walk round a town until somebody of the wild with this affix is close. */
async function findAffixed(id: NodeId, affix: string): Promise<void> {
  const n = NODES[id];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, r = n.radius + 12;
    await travel(player, n.x + Math.sin(a) * r, n.z + Math.cos(a) * r);
    await player.waitForTimeout(500);
    if (await player.evaluate((x) => window.__GAME_DEBUG__!.entities.some((e) => e.hostile && e.meta.affix === x && e.state !== 'dead' && e.distance < 22), affix)) return;
  }
  throw new Error(`nobody ${affix} around ${id}`);
}
