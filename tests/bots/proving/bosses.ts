import { ABILITIES, AURAS, ENEMY_ABILITIES } from '@frontier/shared';
import { BOSSES, BOSS_SIZES, USUAL_FOES, type BossId, type BotSkill, type ModeId } from '@frontier/shared/proving';
import { fieldFights, mean, pct, type FieldFight, type FieldOutcome } from './field.ts';

/**
 * Bots against the bosses of the field: how often they win, how long it takes, how many fall, and what each class brings.
 *   WORLD=frontline npx tsx tests/bots/proving/bosses.ts [fights each 8]
 *   ONLY=golem,storm  SIZES=3,5,10,25  SKILL=new|good|best  POWER=140  FOES=140 (as strong as somebody with so much power)
 *   WHAT=1 what each class did, and what hurt and killed them
 */
const runs = Number(process.argv[2] ?? 8), skill = (process.env.SKILL ?? 'good') as BotSkill, power = Number(process.env.POWER ?? 140), foes = Number(process.env.FOES ?? power), at = performance.now();
const ids = (process.env.ONLY?.split(',') ?? BOSSES.map((b) => b.id)) as BossId[], sizes = process.env.SIZES?.split(',').map(Number) ?? [...BOSS_SIZES];
const asked: { boss: BossId; people: number; fight: FieldFight }[] = ids.flatMap((boss) => sizes.flatMap((people) => Array.from({ length: runs }, (_, i) => ({ boss, people, fight: { mode: `boss_${people}` as ModeId, power, foes: { ...USUAL_FOES, boss, power: foes }, seed: i + 1, skill } }))));
const all = await fieldFights(asked.map((a) => a.fight));
const named = (id: string): string => (ABILITIES[id] ?? ENEMY_ABILITIES[id] ?? AURAS[id])?.name ?? (id || 'weapon');

function what(mine: readonly FieldOutcome[]): string {
  const trees = new Map<string, FieldOutcome['reports']>(), hurt = new Map<string, number>(), fell = new Map<string, number>(); let n = 0;
  for (const o of mine) for (const r of o.reports) {
    trees.set(r.tree, [...trees.get(r.tree) ?? [], r]); n++;
    for (const b of r.blows) { const k = `${o.foes.find((f) => f.id === b.from)?.name ?? '?'}: ${named(b.abil)}`; hurt.set(k, (hurt.get(k) ?? 0) + b.amount); }
    if (r.fell) { const k = named(r.fell.abil); fell.set(k, (fell.get(k) ?? 0) + 1); }
  }
  const sum = [...hurt.values()].reduce((a, b) => a + b, 0), row = ([t, l]: [string, FieldOutcome['reports']]): string => { const s = (k: 'damage' | 'healing' | 'taken'): string => mean(l.map((r) => r[k] / Math.max(1, r.liveMs / 1000))).toFixed(0).padStart(5); return `      ${t.padEnd(14)} a second: damage ${s('damage')}, healing ${s('healing')}, taken ${s('taken')}   idle ${pct(mean(l.map((r) => r.idleMs / Math.max(1, r.liveMs))))}  interrupts ${mean(l.map((r) => r.interrupts)).toFixed(1)}  fell ${pct(mean(l.map((r) => (r.fell ? 1 : 0))))}`; };
  return `${[...trees].map(row).join('\n')}\n      hurt by: ${[...hurt].sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => `${k}${pct(v / sum)}`).join(', ')}\n      fell to: ${[...fell].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ')} (of ${n})`;
}
console.log(`${runs} fights each, bots: ${skill}, power ${power} against ${foes}`);
for (const boss of ids) for (const people of sizes) {
  const mine = all.filter((_, i) => asked[i]!.boss === boss && asked[i]!.people === people), won = mine.filter((o) => o.won), lost = mine.filter((o) => !o.won);
  console.log(`${boss.padEnd(9)} ${String(people).padStart(2)}: won ${pct(won.length / mine.length)}  seconds when won ${mean(won.map((o) => o.seconds)).toFixed(0).padStart(3)}, when lost ${mean(lost.map((o) => o.seconds)).toFixed(0).padStart(3)} with ${pct(mean(lost.map((o) => o.foeLeft)))} of him left  fallen ${mean(mine.map((o) => o.fallen)).toFixed(1)}  nobody fell ${pct(mean(mine.map((o) => (o.fallen === 0 ? 1 : 0))))}  ${mean(mine.map((o) => o.msPerTick)).toFixed(2)} ms a tick`);
  if (process.env.WHAT) console.log(what(mine));
}
console.log(`${((performance.now() - at) / 1000).toFixed(0)} s`);
