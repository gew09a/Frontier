import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { contHeight, FLYING, knowMouths, landInstalled, PEOPLE, regionAt, regionOf, TALES, underlandOf, type Land, type PersonId } from '@frontier/shared';
import { nextOffer, type TaleLog } from '../src/ui/logic/tales.ts';
import { createTracking } from '../src/ui/tracking.ts';
import { join, startServer, type TestServer } from './headless.ts';

/** On the real ground. The files are read by server code, which the client must not be compiled against. */
const { installRealLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): Land };
if (!landInstalled()) installRealLand();

const at = (id: string) => PEOPLE[id as PersonId], ilse = at('hollowdown:garrod'), idony = at('sallowfen:idony');
/** Done with Briarvale, and nothing in the log. */
const free: TaleLog = { log: [], done: new Set(Object.values(TALES).filter((t) => t.region === null).map((t) => t.id)) };

describe('whom the arrow goes to, out in the world', () => {
  it('is somebody of the country underfoot: after a coach or a stone at once, and not for a corner that a road cuts', () => {
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1));
    // In the air nobody looks for a way on foot, which is what takes long.
    const me = { name: 'Una', level: 12, mode: FLYING, x: ilse.x + 3, z: ilse.z }, state = { quests: { log: [] }, tales: free, zone: 'continent', me, entities: new Map() } as Record<string, unknown>;
    const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]);
    const look = (): string | null => { clock += 1000; t.update(); const f = t.followed; return f?.kind === 'tale' ? regionOf(f.d.giver as PersonId) : null; };
    try {
      expect(look()).toBe('hollowdown');
      Object.assign(me, { x: idony.x + 3, z: idony.z }); expect(look(), 'by coach').toBe('sallowfen');
      Object.assign(me, { x: ilse.x + 3, z: ilse.z }); expect(look(), 'and back').toBe('hollowdown');
      let out = 0; while (regionAt(ilse.x + out, ilse.z) === 'hollowdown') out += 5;
      const was = t.followed?.id; for (const over of [-6, 20, 60, 100, 60, -6]) { Object.assign(me, { x: ilse.x + out + over }); look(); expect(t.followed?.id, `${over} m over the border`).toBe(was); }
      // Work I have in hand is mine wherever I am.
      state.tales = { ...free, log: [{ id: 'tale:hollowdown:arrivals', status: 'ready', parts: [0], goals: [{ x: ilse.x, z: ilse.z, r: 4 }] }] };
      Object.assign(me, { x: ilse.x + 3, z: ilse.z }); look(); t.follow('tale:hollowdown:arrivals'); Object.assign(me, { x: idony.x + 3, z: idony.z }); look(); expect(t.followed?.id).toBe('tale:hollowdown:arrivals');
    } finally { now.mockRestore(); }
  });

  it('has work of my level: nobody goes back four levels to carry a word, and where nothing is left it leads on', () => {
    for (let l = 8; l <= 50; l++) { const d = nextOffer(free, l, 'mage', 'hollowdown', ilse.x, ilse.z); if (d) expect(d.level, `${d.name} at ${l}`).toBeGreaterThan(l - 4); if (l >= 20) expect(d?.name ?? null, `at ${l}`).toBeNull(); }
    for (const l of [16, 20, 24, 32, 40, 48]) { const d = nextOffer(free, l, 'mage', 'anywhere', ilse.x, ilse.z); expect(d, `at ${l}`).not.toBeNull(); expect(Math.abs(d!.level - l), `${d!.name} at ${l}`).toBeLessThanOrEqual(3); }
    const state = { quests: { log: [] }, tales: free, zone: 'continent', me: { name: 'Una', level: 24, x: ilse.x + 3, z: ilse.z }, entities: new Map() } as Record<string, unknown>;
    const f = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]).followed;
    expect(f).toMatchObject({ kind: 'tale', asks: true }); expect(f?.kind === 'tale' && regionOf(f.d.giver as PersonId)).not.toBe('hollowdown');
  });
});

describe('down in a cave', () => {
  it('the arrow leads to the mouth, and the metres are those to whom one is going, not to the daylight', () => {
    const now = vi.spyOn(performance, 'now').mockImplementation(() => 1000), mouth = { x: -3792, z: 2290 };
    const me = { name: 'Una', level: 12, x: -3796.5, z: 2310, sheet: 1 }, state = { quests: { log: [] }, tales: { ...free, log: [{ id: 'tale:hollowdown:arrivals', status: 'ready', parts: [0], goals: [{ x: ilse.x, z: ilse.z, r: 4 }] }] }, zone: 'continent', me, entities: new Map() } as Record<string, unknown>;
    // As the client has it from the moment he is out there.
    knowMouths(underlandOf('continent', contHeight)!.mouths);
    try {
      const t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]); t.follow('tale:hollowdown:arrivals');
      const way = t.lead(t.followed!), beyond = Math.hypot(ilse.x - mouth.x, ilse.z - mouth.z);
      expect(Math.hypot(way.x - mouth.x, way.z - mouth.z), 'towards the mouth').toBeLessThan(Math.hypot(me.x - mouth.x, me.z - mouth.z));
      expect(way.away).toBeGreaterThan(beyond + 15); expect(way.away).toBeLessThan(beyond * 1.8 + 60);
      expect(t.lead(t.followed!).away, 'asked again').toBe(way.away);
    } finally { now.mockRestore(); }
  }, 60_000);
});

describe('whoever is sent after beasts', () => {
  const d = TALES['tale:palewaste:labels']!, camp = at('palewaste:hanneke'), place = { x: camp.x + 900, z: camp.z, r: 80 };
  it('is not led to stronger ones on the way, and at the place itself to whatever counts', () => {
    const wolf = (id: number, level: number, x: number) => [id, { id, kind: 'enemy', def: 'palewaste:table_wolf', hostile: true, state: 'idle', level, x, z: camp.z, meta: {} }] as const;
    const me = { name: 'Una', level: 38, mode: FLYING, x: camp.x, z: camp.z }, state = { quests: { log: [] }, tales: { ...free, log: [{ id: d.id, status: 'active', parts: d.goals.map((_, i) => (i ? 0 : 6)), goals: d.goals.map(() => place) }] }, zone: 'continent', me, ways: new Set(), entities: new Map([wolf(1, 40, camp.x + 45)]) } as Record<string, unknown>;
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1000)), t = createTracking({ g: { state }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]), goes = (): number => Math.round(t.aim(t.tasks.find((x) => x.id === d.id)!).x - camp.x);
    try {
      expect(goes(), 'past those of 40 beside the camp').toBe(900);
      state.entities = new Map([wolf(1, 40, camp.x + 45), wolf(2, 37, camp.x + 60)]); expect(goes(), 'to one of 37 it meets').toBe(60);
      me.level = 40; state.entities = new Map([wolf(1, 40, camp.x + 45)]); expect(goes(), 'who is 40 himself').toBe(45);
      me.level = 38; me.x = place.x; state.entities = new Map([wolf(3, 40, place.x + 20)]); expect(goes(), 'at the place').toBe(920);
      state.entities = new Map([wolf(4, 42, place.x + 20)]); expect(goes(), 'and never to one four levels up').toBe(900);
    } finally { now.mockRestore(); }
  });
});

describe('whoever has just been given something', () => {
  const log = (...at: readonly (readonly [string, number])[]): TaleLog => ({ ...free, log: at.map(([id, m]) => ({ id: id as `tale:${string}`, status: 'active' as const, parts: [0, 0, 0], goals: [{ x: ilse.x + m, z: ilse.z, r: 4 }] })) as unknown as TaleLog['log'] });
  /** Neither pages nor errands: `had` is in the log already, and then comes `gets`. */
  const [had, gets] = Object.values(TALES).filter((t) => t.region === 'hollowdown' && !t.page && t.level <= 12 && t.goals.some((g) => g.t === 'kill') && !t.group && !t.hard).map((t) => t.id) as [string, string];
  const goes = (near: number, far: number): string | null => {
    const heard = new Map<string, () => void>(), clock = { at: 1000 }, now = vi.spyOn(performance, 'now').mockImplementation(() => (clock.at += 1));
    const state = { quests: { log: [] }, tales: log([had, near]), zone: 'continent', me: { name: 'Una', level: 12, mode: FLYING, x: ilse.x, z: ilse.z }, entities: new Map() } as Record<string, unknown>;
    try {
      const t = createTracking({ g: { state }, on: (e: string, f: () => void) => { heard.set(e, f); } } as unknown as Parameters<typeof createTracking>[0]);
      expect(t.followed?.id).toBe(had); clock.at += 60_000;
      state.tales = log([had, near], [gets, far]); heard.get('local:tales')!();
      return t.followed?.id ?? null;
    } finally { now.mockRestore(); }
  };
  it('is shown the way there, but not past what lies at his feet to something a long way off', () => {
    expect(goes(300, 420), 'both some way off').toBe(gets);
    expect(goes(90, 420), 'not far enough to put it off').toBe(gets);
    expect(goes(90, 900), 'first what is here').toBe(had);
    expect(goes(300, 900), 'nothing is here').toBe(gets);
  });
  it('goes on with the page of the thread, whatever he takes on beside it and however near that is', () => {
    const page = Object.values(TALES).find((t) => t.region === 'hollowdown' && t.page && t.level === 12)!.id;
    const after = (before: readonly (readonly [string, number])[], then: readonly (readonly [string, number])[], follow?: string): string | undefined => {
      const heard = new Map<string, () => void>(), clock = { at: 1000 }, now = vi.spyOn(performance, 'now').mockImplementation(() => (clock.at += 1));
      const state = { quests: { log: [] }, tales: log(...before), zone: 'continent', me: { name: 'Una', level: 12, mode: FLYING, x: ilse.x, z: ilse.z }, entities: new Map() } as Record<string, unknown>;
      try {
        const t = createTracking({ g: { state }, on: (e: string, f: () => void) => { heard.set(e, f); } } as unknown as Parameters<typeof createTracking>[0]); clock.at += 60_000; if (follow) t.follow(follow);
        state.tales = log(...before, ...then); heard.get('local:tales')!(); return t.followed?.id;
      } finally { now.mockRestore(); }
    };
    expect(after([[page, 1600]], [[gets, 60]], page), 'already on the page').toBe(page);
    expect(after([[had, 300]], [[page, 1600], [gets, 60]]), 'both from the same window').toBe(page);
    expect(after([[page, 1600], [had, 300]], [[gets, 60]], had), 'who has chosen something else is shown the new one').toBe(gets);
  });
});

describe('the corner of the screen, for whoever comes back', () => {
  it('shows who is next, also when he left with nothing there; what he took down himself stays down', () => {
    const kept = new Map([['frontier.tracked.Una', '[]']]); vi.stubGlobal('window', { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } } });
    try {
      const fold = { id: 'tale:hollowdown:to_the_fold', status: 'ready' as const, parts: [0], goals: [{ x: ilse.x + 900, z: ilse.z, r: 4 }] }, comes = (tales: TaleLog) => createTracking({ g: { state: { quests: { log: [] }, tales, zone: 'continent', me: { name: 'Una', level: 11, x: ilse.x + 3, z: ilse.z }, entities: new Map() } }, on: () => {} } as unknown as Parameters<typeof createTracking>[0]);
      const t = comes(free); expect(t.followed).toMatchObject({ asks: true }); expect(t.pinned).toEqual([t.followed!.id]);
      const other = comes({ ...free, log: [fold] }); expect(other.pinned).not.toContain(fold.id);
    } finally { vi.unstubAllGlobals(); }
  });
});

describe('a line that drops and comes back', () => {
  const kept = new Map<string, string>(), work = Object.values(TALES).filter((t) => t.region === 'hollowdown' && !t.page).slice(0, 4).map((t) => t.id), log = { ...free, log: work.map((id) => ({ id, status: 'active' as const, parts: [0, 0, 0], goals: [{ x: ilse.x + 60, z: ilse.z, r: 4 }] })) } as unknown as TaleLog;
  it('leaves in the corner what stood there, and what he had taken down stays down: on the same page, and on the next one', () => {
    kept.clear(); vi.stubGlobal('window', { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } } });
    let clock = 1000; const now = vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1)), heard = new Map<string, () => void>(), una = { name: 'Una', level: 11, mode: FLYING, x: ilse.x, z: ilse.z };
    const state = { connected: true, quests: { log: [] }, tales: log, zone: 'continent', me: una as unknown, entities: new Map() } as Record<string, unknown>, ui = { g: { state }, on: (e: string, f: () => void) => { heard.set(e, f); } } as unknown as Parameters<typeof createTracking>[0];
    /** The same steps as in game/Session.ts, with a picture between any two of them. */
    const drops = (t: ReturnType<typeof createTracking>): void => {
      const picture = (): void => { clock += 50; void t.pinned; void t.followed; t.update(); };
      state.connected = false; picture();
      state.quests = { log: [] }; state.tales = { log: [], done: new Set() }; picture();
      state.connected = true; state.me = null; heard.get('local:zone')!(); picture();
      state.me = { ...una }; picture(); state.quests = { log: [] }; heard.get('local:quests')!(); picture(); state.tales = { ...log }; heard.get('local:tales')!(); picture();
    };
    try {
      const t = createTracking(ui); clock += 60_000; t.pin(work[1]!, false); const other = t.tasks.find((x) => x.id !== t.followed!.id && x.id !== work[1])!.id; t.follow(other);
      const stood = [...t.pinned].sort(); expect(stood.length).toBeGreaterThanOrEqual(3); expect(stood).not.toContain(work[1]);
      drops(t); expect([...t.pinned].sort(), 'on the same page').toEqual(stood); expect(t.followed?.id, 'and the arrow goes where it went').toBe(other);
      clock += 60_000; drops(t); clock += 60_000; void t.pinned; expect([...t.pinned].sort(), 'and a second time').toEqual(stood); expect(t.followed?.id).toBe(other);
      expect([...createTracking(ui).pinned].sort(), 'on the next page').toEqual(stood);
    } finally { now.mockRestore(); vi.unstubAllGlobals(); }
  });
});

describe('a move to another zone', () => {
  let server: TestServer; beforeAll(async () => { server = await startServer(40); }, 90_000); afterAll(() => server.close());
  it('is over when it is told: whoever asks then where I am hears of the new place', async () => {
    const p = await join(server, 'warrior'), { state, bus } = p.core, told: { zone: string; x: number; z: number }[] = [];
    try {
      bus.on('local:zone', () => { if (state.me) told.push({ zone: state.zone!, x: state.me.x, z: state.me.z }); });
      p.dev({ k: 'goto', to: 'wethercross' }); await p.until('the continent', () => state.zone === 'continent', 20_000); await p.run(300);
      const [first] = told; expect(first?.zone).toBe('continent'); expect(Math.hypot(first!.x - state.me!.x, first!.z - state.me!.z)).toBeLessThan(3);
    } finally { p.close(); }
  }, 60_000);
});
