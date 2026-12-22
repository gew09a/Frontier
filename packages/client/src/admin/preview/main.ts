/**
 * The dashboard without a server: /admin-preview.html?scene=inbox
 *   inbox    two proposals, one of them with trimmed actions
 *   blocked  the world has moved and the guardrails stand in the way
 *   xss      a model that tries to write HTML
 *   busy     a siege is running, a lot has been decided
 *   empty    nothing waits
 *   gate     no token
 * `window.fake` is the world, to change it under the dashboard's feet.
 */
import type { DMDirective } from '@frontier/shared/dm';
import { createFakeWorld, FAKE_TOKEN, installFakeApi, propose, type FakeWorld } from './fakeApi.ts';

declare global { interface Window { fake: FakeWorld } }
const scene = new URLSearchParams(location.search).get('scene') ?? 'inbox';
const w = window.fake = createFakeWorld();
const MIN = 60_000, ago = (m: number) => new Date(Date.now() - m * MIN).toISOString();

const RISING: DMDirective = {
  version: 1, tension: 'rising',
  summary: 'The enemy digs in at Ashen Ford and turns its eyes on Stonewake. Raiders there move faster, but whoever stands against them finds better loot.',
  reasoning: 'Stonewake is where the players are: 340 player minutes since the last snapshot, against 60 elsewhere. They win most fights (wipe rate 21%) and the last siege ended four days ago, so there is room for pressure. An Outpost at Ashen Ford gives them a target within one road of home. The loot bonus rewards those who go out to meet it instead of waiting behind the walls.',
  actions: [
    { type: 'build_stronghold', node: 'ashen_ford' }, { type: 'move_forces', from: 'broken_spire', to: 'stonewake', strength: 2 }, { type: 'set_mob_affix', node: 'stonewake', affix: 'swift', days: 2 },
    { type: 'set_loot_modifier', node: 'stonewake', rarityBonus: 0.08, days: 2 }, { type: 'declare_siege', node: 'stonewake', intensity: 3, reason: 'The town is the most visited place on the frontier.' },
    { type: 'publish_rumor', node: 'ashen_ford', text: 'Ferrymen on the Ford swear they saw black timber coming down the river, and no one steering it.' },
  ],
};
const QUIET: DMDirective = { version: 1, tension: 'breather', summary: 'A quiet stretch: better finds around Amberfield while the players catch their breath.', reasoning: 'Deaths rose by a third yesterday. A calm place with good loot gives people a reason to log in without another fight.', actions: [{ type: 'set_loot_modifier', node: 'amberfield', rarityBonus: 0.05, days: 3 }, { type: 'publish_rumor', node: 'amberfield', text: 'The harvest is in, and the merchants are buying.' }] };
const EVIL = '<img src=x onerror="window.__xss=1"><script>window.__xss=2</script>';

if (scene === 'xss') propose(w, { version: 1, tension: 'climax', summary: `Look here ${EVIL}`, reasoning: `${EVIL} because`, actions: [{ type: 'publish_rumor', node: 'millbrook', text: EVIL }, { type: 'spawn_world_boss', node: 'broken_spire', name: '<b>Bold</b>' }] }, { model: EVIL, provider: 'openai' });
else if (scene !== 'empty' && scene !== 'gate') {
  propose(w, QUIET, { createdAt: ago(190), trigger: 'schedule' });
  const r = propose(w, RISING, { createdAt: ago(4) });
  if (scene === 'blocked') { w.states.ashen_ford.owner = 'player'; w.states.ashen_ford.tier = 1; r.revision = 2; }
}
if (scene === 'busy') {
  w.sieges = [{ id: 's1', node: 'stonewake', from: 'broken_spire', stage: 'assault', meter: -14, intensity: 2, days: 3.8, totalDays: 7, nextStageMs: 100 * MIN, driftPerHour: -3.8, boss: null, outcome: null, contributed: { kills: 31, quests: 44, boss: 0, mine: 0, today: 0 } }];
  for (const [status, d, note, m] of [['APPROVED', QUIET, 'Good timing.', 2000], ['REJECTED', RISING, 'Too hard for who is online.', 3400], ['SUPERSEDED', QUIET, null, 5200]] as const) {
    const r = propose(w, d, { createdAt: ago(m), decidedAt: ago(m - 9), decidedBy: 'admin', note, status, gameDay: 9 - m / 2000 });
    w.pending = w.pending.filter((x) => x !== r); w.closed.push(r);
    w.audit.push({ id: `x${m}`, at: ago(m - 9), actor: 'admin', action: `directive.${status.toLowerCase()}`, target: r.id, before: 'PENDING_APPROVAL', after: status });
  }
  w.audit.push({ id: 'y', at: ago(6000), actor: 'admin', action: 'siege.set', target: 's0', before: { meter: -12, days: 2.1 }, after: { meter: 10, days: 2.1 } });
}
installFakeApi(w);
if (scene !== 'gate') location.hash = `token=${FAKE_TOKEN}`;
await import('../main.ts');
