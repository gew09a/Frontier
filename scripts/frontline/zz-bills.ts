import { settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { nextToMake, PATTERNS } from '../../packages/shared/src/crafts/index.ts';
settleFrontline();
for (const c of ['warrior','mage','ranger'] as const) { const gear: any = {}; console.log(c, 'weapon', JSON.stringify(nextToMake(c, {} as any, [], {}, 'weapon')?.stuff.map((s) => `${s.id} ${s.need}`)));
 for (let i = 0; i < 4; i++) { const n = nextToMake(c, gear, [], {})!; console.log('   ', n.slot, JSON.stringify(n.stuff.map((s) => `${s.id} ${s.need}`))); gear[n.slot] = { made: true }; } }
