import { AREAS, AREA_IDS, DUNGEONS, DUNGEON_IDS, NODES, NODE_IDS, REGIONS, REGION_IDS, contSites, countryOf, pagesOf, siteName, type DungeonId, type RegionId } from '@frontier/shared';
import { ensureLand } from '../../../net/land.ts';
import { h } from '../../dom.ts';
import type { Ui } from '../../ui.ts';
import { button, choice, group, note, sure, tick, type Choice } from './kit.ts';

const KIND: Readonly<Record<string, string>> = { capital: 'capital', town: 'town', harbour: 'harbour', village: 'village', gate: 'gate', dungeon: 'dungeon', camp: 'camp', ruin: 'ruin', waystone: 'waystone', founding: 'free ground', landmark: 'landmark' };
const byText = (a: readonly [string, string], b: readonly [string, string]): number => a[1].localeCompare(b[1]);
/** Everything that has a name in a country, or in Briarvale, or on the Frontier. */
export function placesOf(land: string): Choice {
  if (land === 'briarvale') return AREA_IDS.map((id) => [id, AREAS[id].name] as const).sort(byText);
  if (land === 'frontier') return NODE_IDS.map((id) => [id, NODES[id].name] as const).sort(byText);
  return contSites().filter((s) => s.region === land && s.kind !== 'founding').map((s) => [s.id, `${siteName(s)} (${KIND[s.kind] ?? s.kind})`] as const).sort(byText);
}

/** To any place, into any dungeon and any room of it, to any page of a country's story. */
export function placesPage(ui: Ui, page: HTMLElement): { draw(): void } {
  const { state, intents } = ui.g;
  const go = (land: string, id: string): void => {
    if (land === 'briarvale') { const a = AREAS[id as keyof typeof AREAS]; intents.dev({ k: 'toPoint', zone: 'briarvale', x: a.x, z: a.z }); } else if (land === 'frontier') { const n = NODES[id as keyof typeof NODES]; intents.dev({ k: 'toPoint', zone: 'frontier', x: n.x, z: n.z }); } else intents.dev({ k: 'goto', to: id });
  };
  let built = false, failed = false;
  const wait = note(page, 'Unrolling the maps…');
  /** Told to go to a room of a dungeon I am not in yet. */
  let after: { id: DungeonId; room: string; clear: boolean } | null = null;
  ui.on('local:dungeon', () => { if (after && state.dungeon?.id === after.id) { const { room, clear } = after; after = null; intents.dev({ k: 'dungeonAt', room, ...(clear ? { clear: true } : {}) }); } });

  const build = (): void => {
    wait.hidden = true;
    const p = group(page, 'A place'), lands: Choice = [['briarvale', 'Briarvale'], ...REGION_IDS.map((r) => [r, `${REGIONS[r].name} (${REGIONS[r].levels.join(' to ')})`] as const), ['frontier', 'The Frontier']];
    const land = choice(p, 'Country', lands), place = choice(p, 'Place', placesOf('briarvale'));
    land.el.addEventListener('change', () => place.fill(placesOf(land.value)));
    button(p, 'Go there', () => go(land.value, place.value));
    const f = h('form', 'dev__find', p), name = h('input', 'field', f, { type: 'text', maxlength: 60, placeholder: 'Or type a name', 'aria-label': 'Name of a place', autocomplete: 'off', spellcheck: 'false' });
    h('button', 'btn btn--plain', f, { type: 'submit', text: 'Go' });
    f.addEventListener('submit', (e) => { e.preventDefault(); const to = name.value.trim(); if (to) intents.dev({ k: 'goto', to }); });
    note(p, 'Or on any big map: hold Ctrl and click.');

    const d = group(page, 'A dungeon'), rooms = (id: DungeonId): Choice => [['', 'The entrance'], ...DUNGEONS[id].checkpoints.slice(1).map((c) => [c.id, `Waking place: ${c.id.replace(/[_-]/g, ' ')}`] as const), ...DUNGEONS[id].rooms.map((r) => [r.id, r.name] as const)];
    const which = choice(d, 'Dungeon', DUNGEON_IDS.map((id) => [id, DUNGEONS[id].name] as const)), room = choice(d, 'Door or room', rooms(DUNGEON_IDS[0]!)), clear = tick(d, 'Everything before it done');
    which.el.addEventListener('change', () => room.fill(rooms(which.value as DungeonId)));
    button(d, 'Go inside', () => {
      const id = which.value as DungeonId, want = room.value;
      if (state.zone !== id) { after = want ? { id, room: want, clear: clear.el.checked } : null; intents.dev({ k: 'dungeon', id }); } else intents.dev({ k: 'dungeonAt', room: want || DUNGEONS[id].checkpoints[0]!.id, ...(want && clear.el.checked ? { clear: true } : {}) });
    });
    button(d, 'Before its door', () => intents.dev({ k: 'goto', to: DUNGEONS[which.value as DungeonId].site }), true);

    const told = REGION_IDS.filter((r) => pagesOf(r).length > 0);
    if (told.length === 0) return;
    const t = group(page, 'A page of a story'), pages = (r: RegionId): Choice => pagesOf(r).map((q, i) => [String(i + 1), `${i + 1}. ${q.name} (level ${q.level})`] as const);
    const of = choice(t, 'Country', told.map((r) => [r, countryOf(r)] as const)), n = choice(t, 'Page', pages(told[0]!));
    of.el.addEventListener('change', () => n.fill(pages(of.value as RegionId)));
    sure(t, 'Go to that page', 'It changes me. Go?', () => intents.dev({ k: 'page', n: Number(n.value), land: of.value }));
    note(t, 'Level, gear and quests of this character become those of somebody who has come that far. That stays.');
  };
  return {
    draw() {
      if (built || failed) return;
      built = true;
      ensureLand().then(build, () => { built = false; failed = true; wait.textContent = 'The maps could not be fetched.'; setTimeout(() => { failed = false; }, 5000); });
    },
  };
}
