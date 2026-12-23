import { ENEMIES, HOLDS, WARLORDS, captainFor, type ClassId, type EnemyDef, type EnemyId } from '@frontier/shared';
import { duel } from './realmBalance.ts';
import { GOOD } from './rotations.ts';

/**
 * The Host against each class in ordinary gear of the same level: soldiers one by one, captains of holds as they stand in the
 * list, warlords alone and against three. What it should say: docs/host.md.
 * Run: npx tsx tests/bots/hostBalance.ts [ranks|squads|captains|lords] [runs]
 */
const CLASSES = ['warrior', 'mage', 'ranger'] as const, [what = 'ranks', n = '6'] = process.argv.slice(2), runs = Number(n);
const at = (id: string, level: number): EnemyDef => ENEMIES[id as EnemyId] && { ...ENEMIES[id as EnemyId], level: ENEMIES[id as EnemyId].level, ...({ spawnLevel: level }) } as EnemyDef;
const cell = (party: readonly ClassId[], defs: readonly EnemyDef[], level: number): string => { const o = duel(party, defs, level, GOOD, runs); return `${String(Math.round(o.wins * 100)).padStart(3)}% ${o.seconds.toFixed(0).padStart(3)}s ${Number.isNaN(o.hpLeft) ? '  -' : String(Math.round(o.hpLeft * 100)).padStart(3)}hp`; };
/** The same enemy as it stands at that level: hit points and power follow the line of its definition. */
const grown = (id: string, level: number): EnemyDef => { const d = at(id, level), k = level - d.level; return { ...d, level, hp: d.hp + d.hpPerLevel * k, power: d.power + d.powerPerLevel * k }; };
const row = (id: string, level: number, parties: readonly (readonly ClassId[])[]): void => console.log(`${String(level).padStart(2)} ${id.padEnd(20)} ${ENEMIES[id as EnemyId].rank.padEnd(9)} ${parties.map((p) => cell(p, [grown(id, level)], level)).join('  |  ')}`);
const solo = CLASSES.map((c) => [c] as const), trio = [['warrior', 'mage', 'ranger'] as const];
if (what === 'ranks') for (const [id, levels] of [['host:levy', [6, 14, 22]], ['host:pike', [6, 14, 30]], ['host:potter_boy', [6, 14, 22]], ['host:crossbow', [8, 20, 45]], ['host:hound', [6, 20, 45]], ['host:stoker', [10, 24, 45]], ['host:sapper', [12, 30]], ['host:veteran', [18, 34, 50]], ['host:glazier', [22, 40]], ['host:ganger', [6, 14, 26]], ['host:ogre', [14, 30]], ['host:fired', [16, 34, 50]], ['host:drake', [30, 46]], ['host:slagger', [38, 48]], ['host:oathed', [38, 50]]] as const) for (const l of levels) row(id, l, solo);
/** As they stand in a yard. */
const SQUADS: readonly (readonly [string, readonly string[]])[] = [['two on foot', ['levy', 'pike']], ['foot and shot', ['levy', 'crossbow']], ['foot and hound', ['pike', 'hound']], ['fire and foot', ['stoker', 'veteran']], ['three of them', ['levy', 'pike', 'crossbow']]];
if (what === 'squads') for (const l of [8, 14, 22, 30, 40, 50]) for (const [name, who] of SQUADS) console.log(`${String(l).padStart(2)} ${name.padEnd(16)} ${solo.map((p) => cell(p, who.map((w) => grown(`host:${w}`, l)), l)).join('  |  ')}`);
if (what === 'captains') { const seen = new Set<string>(); for (const h of HOLDS) { if (h.kind === 'stronghold' || h.kind === 'kiln') continue; const id = captainFor(h.id, h.kind, h.level, (Math.abs([...h.id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7)) % 997) / 997), band = Math.round(h.level / 12); if (seen.has(`${id}${band}`)) continue; seen.add(`${id}${band}`); row(id, h.level, solo); } }
if (what === 'lords') for (const h of HOLDS.filter((q) => q.kind === 'stronghold')) row(WARLORDS[h.id]!, h.level, [...solo, ...trio]);
