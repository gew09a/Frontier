/** npx tsx scripts/dungeon-measure.ts [id ...]: what a machine can say about docs/DUNGEON_WORLDS.md, for every dungeon or for these. */
import { installRealLand } from '../packages/server/src/world/land.ts';
import { DUNGEONS, DUNGEON_IDS, isDungeon, isOfCountry } from '../packages/shared/src/index.ts';
import { checkDungeon } from '../packages/shared/src/dungeons/check.ts';
import { measureDungeon } from '../packages/shared/src/dungeons/measure.ts';

const asked = process.argv.slice(2), ids = asked.length ? asked.filter(isDungeon) : [...DUNGEON_IDS]; if (ids.some((id) => isOfCountry(DUNGEONS[id]))) installRealLand();
/** What the page asks for: from here to there. */
const say = (what: string, got: string, ok: boolean, wants: string): void => console.log(`  ${ok ? ' ' : '!'} ${what.padEnd(26)}${got.padEnd(44)}${wants}`);
for (const id of ids) {
  const def = DUNGEONS[id], t = performance.now(), m = measureDungeon(def), wrong = checkDungeon(def);
  console.log(`\n${def.name} (${id})`);
  say('ground', `${m.ground.toLocaleString('en')} m2`, m.ground >= 30_000, '30,000 to 70,000');
  say('door to last boss', m.way ? `${m.way.metres} m${m.way.legs > 1 ? ` in ${m.way.legs} pieces` : ''}, as the crow flies ${Math.round(m.way.metres * m.way.straight)}` : 'no way', !!m.way && (m.way.noJumps ?? m.way.metres) >= 800 && m.way.straight < 0.6, '800 to 1400, never one straight line');
  if (m.way) console.log(`${' '.repeat(30)}${m.way.noJumps === null ? 'and no way for whoever jumps down nowhere' : `${m.way.noJumps} m for whoever jumps down nowhere`}`);
  say('heights one stands on', `${m.heights.low.toFixed(1)} to ${m.heights.high.toFixed(1)} m`, m.heights.high - m.heights.low >= 20, 'down on where one will be, up at where one was');
  say('width of the way', `${m.wide.mean.toFixed(1)} m in the mean, ${m.wide.least.toFixed(1)} at the narrowest`, m.wide.mean >= 8, '8, unless it is tight on purpose');
  say('longest looks', m.views.map((v) => `${v.metres}`).join(', ') + ' m', m.views.filter((v) => v.metres >= 120).length >= 4, 'four times 120 to 250'); for (const v of m.views) console.log(`${' '.repeat(30)}${v.metres} m from ${v.from} (${v.at.join(', ')}) to ${v.to}`);
  say('districts', `${m.districts.length}`, m.districts.length >= 3 && m.districts.length <= 9, 'three to six on the way'); console.log(`${' '.repeat(30)}${m.districts.map((d) => `${d.id} ${d.metres}`).join(', ')}`);
  say('packs', `${m.packs.all}, heads ${m.packs.heads[0]} to ${m.packs.heads[1]}, ${m.packs.walking} walking`, true, '');
  say('on the way, to go round', `${m.packs.onWay}, of them ${m.packs.round}`, m.packs.onWay === 0 || m.packs.round / m.packs.onWay >= 1 / 3, 'a third at least');
  say('30 m with nothing new', m.empty.length ? m.empty.map((e) => `${e.metres} m from ${e.from} (${e.room})`).join('; ') : 'nowhere', m.empty.length === 0, 'nowhere');
  say('the proof-reader', wrong.length ? `${wrong.length}: ${wrong.slice(0, 3).join('; ')}` : 'has nothing to say', wrong.length === 0, '');
  console.log(`    (${((performance.now() - t) / 1000).toFixed(1)} s)`);
}
