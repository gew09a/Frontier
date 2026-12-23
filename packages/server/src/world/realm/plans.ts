import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { BakedPlan } from '@frontier/shared';

const DIR = new URL('../../../../shared/assets/realm/', import.meta.url);

/** Where everything in the regions stands, as scripts/realm/bake.ts wrote it down. A region without a file is worked out at the start instead. */
export function readPlans(dir: URL = DIR): BakedPlan[] {
  const path = fileURLToPath(dir);
  return existsSync(path) ? readdirSync(path).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as BakedPlan) : [];
}
