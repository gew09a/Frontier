import { createOrbitCamera } from '../src/render/camera.ts';
import { CAVES, abbey, houses, mine, walk, type Walker } from './closedWalk.ts';
import { createOrbitBefore } from './was/asBefore.ts';

declare const process: { argv: string[] };
/** The table of the measuring walk: `npx tsx packages/client/test/closedTable.ts [caves|houses|mine|abbey] [before]`. */
const what = process.argv[2] ?? 'caves', spaces = what === 'caves' ? CAVES : what.startsWith('houses') ? houses(what.slice(7)) : what === 'mine' ? [mine()] : [abbey()];
console.log('space                    who     pictures  in rock  sees himself (outside, hidden, too near)  too fast  fastest  turns/min  back   ms');
for (const s of spaces) for (const w of ['runs', 'looks', 'fights'] as Walker[]) for (const fps of process.argv.includes('30') ? [30] : [60]) {
  const c = walk(s, process.argv.includes('before') ? createOrbitBefore : createOrbitCamera, w, fps), pc = (v: number): string => `${((v / c.pictures) * 100).toFixed(1)} %`;
  console.log(s.name.padEnd(24), w.padEnd(7), String(c.pictures).padStart(8), pc(c.rock).padStart(8), pc(c.seen).padStart(13), `(${[c.outside, c.hidden, c.near].map((v) => ((v / c.pictures) * 100).toFixed(1)).join(', ')})`.padEnd(27), String(c.fast).padStart(9), c.top.toFixed(1).padStart(8), c.pumps.toFixed(1).padStart(10), c.back.toFixed(1).padStart(5), c.ms.toFixed(3).padStart(6));
}
