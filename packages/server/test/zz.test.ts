import { it, vi } from 'vitest'; import { writeFileSync } from 'node:fs';
vi.hoisted(() => { (globalThis as any).frontierWorld = 'frontline'; process.env.WORLD = 'frontline'; process.env.FRONT = '1'; process.env.DEEP = '1'; });
it('dump', async () => {
  const s = await import('@frontier/shared');
  const front = (Object.values(s.TALES) as any[]).filter((t) => t.front);
  writeFileSync('/tmp/w-logs/tales.txt', front.map((t) => [t.id, t.giver, t.ender ?? '', t.front.node, t.page ?? '', t.aside ? 'aside' : '', t.front.board ? 'board' : '', t.after.join(','), t.rewards.learns ?? '', t.name, t.goals.map((g: any) => `${g.t}${g.label ? ':' + g.label : ''}`).join('; ')].join(' | ')).join('\n'));
}, 300_000);
