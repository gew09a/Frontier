import { planOf, sitesOf, holdsOf } from '@frontier/shared';
import * as S from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand();
const r = process.argv[2] as never, plan = planOf(r)!;
for (const p of plan.places.values()) console.log(p.hub ? 'HUB ' : 'area', p.row.id, Math.round(p.outline.x), Math.round(p.outline.z), Math.round(p.outline.r));
for (const s of sitesOf(r)) console.log('site', s.id, s.kind, Math.round(s.x), Math.round(s.z));
for (const h of Object.values((S as never as { HOLDS: Record<string, { region?: string; id: string; kind: string; x: number; z: number; level: number }> }).HOLDS)) if (h.region === r) console.log('hold', h.id, h.kind, h.x, h.z, h.level);
