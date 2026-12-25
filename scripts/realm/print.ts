/**
 * Fingerprints of what server and browser work out each for itself (realm/print.ts), one line each: `npx tsx scripts/realm/print.ts [--plans] [--nudge 0.3]`.
 * `--nudge`: that share of all sines, cosines, powers and distances of the language comes out one digit off at the end, as in a browser of another
 * year. Whatever decides where something stands must not notice (exact.ts). `--plans`: the plans of all countries as well, worked out anew.
 */
import { createHash } from 'node:crypto';

const args = process.argv.slice(2), by = args.includes('--nudge') ? Number(args[args.indexOf('--nudge') + 1]) : 0;
if (by > 0) {
  const f = new Float64Array(1), u = new BigInt64Array(f.buffer), off = (v: number, x: number): number => { f[0] = x; const h = Number(((u[0]! * 0x9e3779b97f4a7c15n) >> 40n) & 1023n); if (h >= by * 1024 || v === 0 || !Number.isFinite(v)) return v; f[0] = v; u[0] = u[0]! + (h & 1 ? 1n : -1n); return f[0]!; };
  const all = Math as unknown as Record<string, (...a: number[]) => number>; for (const k of ['sin', 'cos', 'tan', 'atan', 'atan2', 'asin', 'acos', 'exp', 'log', 'log2', 'log10', 'pow', 'hypot', 'cbrt']) { const was = all[k]!; all[k] = (...a) => off(was(...a), (a[0] ?? 0) + (a[1] ?? 0) * 1.37); }
}
const { BOOKS, freshPlan, packPlan, settleRealm, written, printOfLand, printOfTowns } = await import('../../packages/shared/src/index.ts'), { installRealLand } = await import('../../packages/server/src/world/land.ts');
installRealLand();
const say = (o: Record<string, string>): void => { for (const [k, v] of Object.entries(o)) console.log(`${k} = ${v}`); };
if (args.includes('--plans')) for (const b of BOOKS) say({ [`plan ${b.id}`]: createHash('sha1').update(written(packPlan(freshPlan(b)))).digest('hex').slice(0, 16) });
settleRealm(); say(printOfTowns()); say(printOfLand());
process.exit(0);
