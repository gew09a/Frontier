import { installRealLand } from '../packages/server/src/world/land.ts';
installRealLand();
const f = await import('@frontier/shared/frontline') as Record<string, any>;
const s = await import('@frontier/shared') as Record<string, any>;
const plan = f.FRONT_PLAN ?? s.FRONT_PLAN, net = (f.outpostNet ?? s.outpostNet)(plan); console.log('key', net.key, 'sites', net.sites?.length);
import { writeFileSync } from 'node:fs';
writeFileSync(process.argv[2]!, JSON.stringify(net, (k, v) => v instanceof Map ? [...v] : ArrayBuffer.isView(v) ? [...(v as any)].slice(0, 2000) : v, 1));
