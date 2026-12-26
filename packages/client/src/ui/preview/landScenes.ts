import { HOLDS, REGION_IDS, ZONES, contSites, siteById, type ClassId } from '@frontier/shared';
import type { HoldNow } from '../../contracts.ts';
import { ensureLand } from '../../net/land.ts';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

const q = new URLSearchParams(location.search);
/** ?at=<site>&zoom=<steps>&known=<regions, comma separated|all>: somewhere in the Aldermark, with the map or without. */
function stand(f: Fake, at: string, known: readonly string[]): void {
  const s = siteById(q.get('at') ?? at) ?? contSites()[0]!, seen = q.get('known')?.split(',') ?? known;
  f.player((q.get('class') as ClassId | null) ?? 'ranger', Number(q.get('level') ?? 14));
  Object.assign(f.state, { zone: 'continent', zoneDef: ZONES.continent, world: null, finds: new Map(), war: { holds: new Map(HOLDS.map((d) => [d.id, { id: d.id, owner: 'host', strength: 2, ago: 0, at: 0 } as unknown as HoldNow])), marches: [], marchesAt: 0 }, ways: new Set(contSites().filter((w) => seen.includes('all') || seen.includes(w.region)).map((w) => w.id)) });
  f.stand(s.x + Number(q.get('dx') ?? 14), s.z + Number(q.get('dz') ?? 22), Number(q.get('yaw') ?? 2.4));
}
const settled = (): boolean => !document.querySelector('.land__wait:not([hidden])');
const closer = (n: number): void => { for (let i = 0; i < n; i++) document.querySelector<HTMLElement>('.land__tool')?.click(); };

export const LAND_SCENES: Record<string, Scene> = {
  land: { freeze: 2600, before: ensureLand, done: settled, run(f, at, open) { stand(f, 'hollowdown_town', ['hollowdown', 'dawnreach', 'sallowfen']); at(100, () => open('KeyM')); at(500, () => closer(Number(q.get('zoom') ?? 0))); } },
  landall: { freeze: 2600, before: ensureLand, done: settled, run(f, at, open) { stand(f, 'dawnhold', REGION_IDS); at(100, () => open('KeyM')); at(500, () => closer(Number(q.get('zoom') ?? 0))); } },
  landhud: { freeze: 5000, before: ensureLand, run(f) { stand(f, 'hollowdown_town', ['hollowdown']); } },
};
