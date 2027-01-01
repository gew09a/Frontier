import { installRealLand, readNeighbor } from '../packages/server/src/world/land.ts';
import { capes, nearArrives } from '@frontier/shared/frontline';
installRealLand(); nearArrives('southcape', readNeighbor('southcape'));
for (const b of capes.capeBridges()) console.log(b.id, 'L', b.length.toFixed(0), 'ya', b.a[1].toFixed(0), 'yb', b.b[1].toFixed(0), 'slope', Math.max(...[0.01,0.99].map((t) => Math.abs((capes.hangs(b, t + .01) - capes.hangs(b, t - .01)) / (b.length * .02)))).toFixed(2));
for (const v of capes.capeVillages()) console.log(v.id, v.y.toFixed(0), 'houses', v.houses.length, 'lamps', v.lamps.length, 'goods', v.goods.length);
import { contHeight } from '@frontier/shared';
if (process.argv[2]) for (const q of process.argv.slice(2)) { const [id, t] = q.split(':'), b = capes.capeBridges().find((v) => v.id === id)!, x = b.a[0] + (b.b[0] - b.a[0]) * +t!, z = b.a[2] + (b.b[2] - b.a[2]) * +t!; console.log(q, `x=${x.toFixed(1)}&z=${z.toFixed(1)}&h=${(capes.hangs(b, +t!) - contHeight(x, z) + 2.6).toFixed(1)}&yaw=${(b.yaw * 57.3).toFixed(0)}`); }
