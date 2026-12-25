import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import { NODES, type DevCommand, type NodeId, type WireNode } from '@frontier/shared';
import { read, snap } from './helpers.ts';

/** Made up for this run and only ever sent to the server the spec has started. */
const PASSWORD: string = randomUUID();
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });

/** Register, make a character and enter the world, the way a new player does. */
export async function newPlayer(page: Page, user: string, name: string, cls: 'Warrior' | 'Mage' | 'Ranger'): Promise<void> {
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(user);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'New character')).toBeVisible();
  await page.locator('.class-card', { hasText: cls }).click();
  await page.getByLabel('Name').fill(name);
  await page.keyboard.press('Enter');
  await expect(page.locator('.pick', { hasText: name })).toBeVisible();
  await page.keyboard.press('Enter');
  await inFrontier(page);
}

export async function inFrontier(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const d = window.__GAME_DEBUG__;
    return d?.ready && d.zone === 'frontier' && d.world !== null && d.entities.every((e) => e.hasView);
  }, null, { timeout: 90_000 });
}

export const dev = (page: Page, cmd: DevCommand): Promise<void> => page.evaluate((c) => { window.__GAME_DEBUG__!.dev(c); }, cmd);
export const node = (page: Page, id: NodeId): Promise<WireNode> => page.evaluate((n) => window.__GAME_DEBUG__!.world!.nodes[n]!, id);

/** Reshape a node and wait until this client has the new buildings. */
export async function setNode(page: Page, id: NodeId, wish: Omit<Extract<DevCommand, { k: 'setNode' }>, 'k' | 'node'>): Promise<void> {
  await dev(page, { k: 'setNode', node: id, ...wish });
  await page.waitForFunction(({ id, wish }) => {
    const n = window.__GAME_DEBUG__!.world!.nodes[id]!;
    return (Object.entries(wish) as [keyof WireNode, unknown][]).every(([k, v]) => n[k] === v);
  }, { id, wish });
}

/** Distances only. Everything that matters is done on foot and by hand afterwards. */
export async function travel(page: Page, x: number, z: number): Promise<void> {
  // Whoever stands a few steps off already is "there" before the server has answered, and would then be moved in the middle of what comes next.
  const from = await page.evaluate(({ x, z }) => {
    const d = window.__GAME_DEBUG__!, p = d.player!, from = { was: Math.hypot(p.x - x, p.z - z), at: performance.now() };
    d.setMove(0, 0); d.dev({ k: 'teleport', x, z });
    return from;
  }, { x, z });
  await page.waitForFunction(({ x, z, was, at }) => {
    const p = window.__GAME_DEBUG__!.player;
    if (!p) return false;
    const left = Math.max(Math.hypot(p.x - x, p.z - z), Math.hypot(p.server.x - x, p.server.z - z));
    return left < 4 && (was < 1 || left < was / 2 || performance.now() > at + 3000);
  }, { x, z, ...from });
  await page.waitForTimeout(300);
}

/** Run to a point with the real movement code, straight, until within `near` metres. */
export async function walkTo(page: Page, x: number, z: number, near = 1, timeout = 30_000): Promise<void> {
  await page.evaluate(async ({ x, z, near, timeout }) => {
    const d = window.__GAME_DEBUG__!, end = performance.now() + timeout;
    await new Promise<void>((done, fail) => {
      const tick = () => {
        const p = d.player!;
        const dx = x - p.x, dz = z - p.z, left = Math.hypot(dx, dz);
        if (left <= near) { d.setMove(0, 0); done(); return; }
        if (performance.now() > end) { d.setMove(0, 0); fail(new Error(`still ${left.toFixed(1)} m from (${x.toFixed(1)}, ${z.toFixed(1)}) at (${p.x.toFixed(1)}, ${p.z.toFixed(1)})`)); return; }
        d.setMove(dx / left, dz / left);
        requestAnimationFrame(tick);
      };
      tick();
    });
  }, { x, z, near, timeout });
  await page.waitForTimeout(150);
}

/** Walk up to somebody and wait until F points at them. `to`: which of several, by its name. */
export async function approach(page: Page, def: string, to?: string): Promise<number> {
  const e = await read(page, (d) => d.entities.filter((x) => x.kind === 'npc' || x.kind === 'object').map((x) => ({ id: x.id, def: x.def, x: x.x, z: x.z, name: x.name })));
  const goal = e.find((x) => x.def === def && (!to || x.name.includes(to)));
  expect(goal, `a ${def} nearby`).toBeTruthy();
  await walkTo(page, goal!.x, goal!.z, def === 'waystone' ? 1.6 : 2.2);
  await page.evaluate((g) => { const d = window.__GAME_DEBUG__!; d.look(Math.atan2(g.x - d.player!.x, g.z - d.player!.z)); }, goal!);
  await expect.poll(() => read(page, (d) => d.interactId), { message: `F points at the ${def}` }).toBe(goal!.id);
  return goal!.id;
}

/** Same spot, same direction, whatever has been built there since. */
export interface Viewpoint { from: { x: number; z: number }; at: { x: number; z: number }; pitch: number; zoom?: number }
export const viewOf = (id: NodeId, distance: number, angle: number, pitch: number): Viewpoint => {
  const n = NODES[id];
  return { from: { x: n.x + Math.sin(angle) * distance, z: n.z + Math.cos(angle) * distance }, at: { x: n.x, z: n.z }, pitch };
};

/** The outline against the sky in the picture that was just taken, from left to right. */
export const skyline = (page: Page): Promise<number[]> => page.evaluate(() => window.__GAME_DEBUG__!.skyline(300));

/** How unlike two outlines are: the share of the picture's width where they differ by more than a fiftieth of its height, and by how much on average there. */
export function outlineGap(a: readonly number[], b: readonly number[]): { width: number; height: number } {
  const off = a.map((h, i) => Math.abs(h - b[i]!)).filter((d) => d > 0.02);
  return { width: off.length / a.length, height: off.reduce((s, d) => s + d, 0) / Math.max(1, off.length) };
}

/** `bare`: no HUD, and only once the dust of building has settled. For comparing silhouettes. `settleMs` overrides the wait. */
export async function photographFrom(page: Page, v: Viewpoint, name: string, bare = false, settleMs = bare ? 4500 : 700): Promise<void> {
  await travel(page, v.from.x, v.from.z);
  await page.evaluate((v) => { const d = window.__GAME_DEBUG__!; d.look(Math.atan2(v.at.x - v.from.x, v.at.z - v.from.z), v.pitch); }, v);
  await page.waitForTimeout(settleMs);
  await page.evaluate((on) => { document.querySelector<HTMLElement>('#ui')!.style.visibility = on ? 'hidden' : ''; }, bare);
  await snap(page, name);
  await page.evaluate(() => { document.querySelector<HTMLElement>('#ui')!.style.visibility = ''; });
}
