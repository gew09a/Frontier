import { installRealLand, readNeighbor } from '../packages/server/src/world/land.ts';
import { capes, nearArrives } from '@frontier/shared/frontline';
installRealLand(); nearArrives('southcape', readNeighbor('southcape'));
for (const b of capes.capeBridges()) console.log(b.id, 'L', b.length.toFixed(0), 'ya', b.a[1].toFixed(0), 'yb', b.b[1].toFixed(0), 'slope', Math.max(...[0.01,0.99].map((t) => Math.abs((capes.hangs(b, t + .01) - capes.hangs(b, t - .01)) / (b.length * .02)))).toFixed(2));
for (const v of capes.capeVillages()) console.log(v.id, v.y.toFixed(0), 'houses', v.houses.length, 'lamps', v.lamps.length, 'goods', v.goods.length);
