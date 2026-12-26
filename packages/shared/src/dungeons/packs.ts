import type { FixtureDef, PackDef, PackMember } from './types.ts';

/** Who is there for so many players. */
export const membersFor = (def: PackDef, players: number): readonly PackMember[] => def.members.filter((m) => (m.from ?? 1) <= players);

/** Where the i-th of `all` stands to begin with. On patrol they walk in twos, one pair behind the other: `aside` of the way. */
export function postOf(def: PackDef, i: number, all: readonly PackMember[]): { x: number; z: number; yaw: number; aside: number } {
  if (!def.path) return { x: def.x + all[i]!.dx, z: def.z + all[i]!.dz, yaw: def.yaw ?? 0, aside: 0 };
  const [[x, z], [nx, nz]] = def.path as [[number, number], [number, number]], yaw = Math.atan2(nx - x, nz - z), aside = all.length === 1 ? 0 : i % 2 ? 0.9 : -0.9, back = Math.floor(i / 2) * 2;
  return { x: x - Math.sin(yaw) * back + Math.cos(yaw) * aside, z: z - Math.cos(yaw) * back - Math.sin(yaw) * aside, yaw, aside };
}

/** The fight whose spoils a chest holds: the one it needs, or waits for. */
export function wonBy(f: Pick<FixtureDef, 'needs' | 'waits'>): { kind: 'boss' | 'pack'; id: string } | null {
  for (const e of `${f.needs ?? ''}+${f.waits ?? ''}`.split('+')) { const m = /^(boss|pack):(.+):down$/.exec(e); if (m) return { kind: m[1] as 'boss' | 'pack', id: m[2]! }; }
  return null;
}
