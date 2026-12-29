import { wornOf } from '../src/render/frontline/wear/index.ts';
import { buildBody } from '../src/render/characters/body.ts';
import { thinned } from '../src/render/characters/thin.ts';
import { definitionFor } from '../src/render/characters/registry.ts';
for (const cell of [0.055, 0.13]) {
  const out: string[] = [];
  for (const def of ['front:spear', 'front:axe', 'front:slinger', 'front:hound', 'front:singer', 'front:breaker', 'front:shield', 'front:caller', 'front:hand', 'front:militia', 'front:dog', 'wolf', 'boar']) {
    const d = def.startsWith('front') ? wornOf({ def, gear: { kit: 'shore/1' }, level: 13 } as never)! : definitionFor(def, 'enemy'), b = buildBody(d), t0 = performance.now(), t = thinned(b.geometry, cell);
    out.push(`${def.replace('front:', '')} ${b.triangles}->${t.index!.count / 3} (${(performance.now() - t0).toFixed(0)} ms, ${b.geometry.getAttribute('position').count}->${t.getAttribute('position').count})`);
  }
  console.log(cell, out.join(', '));
}
