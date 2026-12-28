import { DUNGEONS, rect, strip, wind, type DungeonDef } from '../src/index.ts';

/** Nothing in it: only a ground to stand on. */
export const none: DungeonDef = { ...DUNGEONS.drowned_abbey, gates: [], pools: [], props: [], fixtures: [], packs: [], traps: [], bosses: [], rules: [], marks: {}, turns: [], pans: [], folk: [], checkpoints: [{ id: 'in', name: '', x: 0, z: -50, yaw: 0 }] };
const room = (id: string): DungeonDef['rooms'][number] => ({ id, name: id, storey: 0, top: 12, roof: 'open', style: 'church' });
const VALLEY = [[-40, -60], [35, -60], [44, 0], [38, 55], [-20, 62], [-44, 20]] as const, TERRACE = [[-60, -30], [-18, -30], [-16, 10], [-24, 30], [-60, 30]] as const;
/** A made-up place for tests: a valley that falls from north to south, a terrace in it with a ramp, a street, a stack of rock, a house, a walk over the street, a stair round a tower, and a causeway through a mere. */
export const DEF: DungeonDef = {
  ...none, rooms: ['valley', 'terrace', 'house', 'walk', 'tower', 'far'].map(room),
  lands: [{
    room: 'valley', outline: VALLEY, y: 4, paving: 'grass',
    forms: [
      { k: 'slope', shape: VALLEY, from: [0, -60], to: [0, 60], y: [8, -4], bank: 0 },
      { k: 'rough', amp: 0.3, wave: 14 },
      { k: 'level', shape: TERRACE, y: 11, bank: 0, paving: 'orchard' },
      { k: 'way', line: [[-10, 30, -1], [-22, 24, 5], [-30, 12, 11]], wide: 5, bank: 1.5 },
      { k: 'way', line: [[0, -58, 8], [6, -10, 3], [0, 40, -2]], wide: 8, bank: 3, paving: 'cobble' },
      { k: 'rock', shape: [[14, 20], [22, 18], [24, 28], [16, 30]] },
    ],
    places: [{ room: 'terrace', shape: TERRACE }],
  }],
  deeps: [{ id: 'mere', y: -2, hurt: 0.1 }],
  floors: [
    { room: 'house', shape: rect(18, -40, 30, -28), y: 6 },
    { room: 'walk', shape: rect(26, -12, 40, 0), y: 11 },
    { room: 'walk', tier: 'walk', shape: strip(-17.5, -6, 26, -6, 3), y: 11, edge: 'parapet', sides: { 0: 'open' } },
    { room: 'far', shape: rect(60, -80, 90, -40), y: 0 },
    { room: 'far', shape: strip(90, -60, 130, -60, 4), y: 0, edge: 'open' },
    { room: 'far', shape: rect(86, -48, 90, -42), y: 0.4 },
    ...wind(75, -60, 6, 3, 0, 0.9, 0, 14, { room: 'tower', tier: 'stair', edge: 'open' }),
    { room: 'tower', tier: 'top', shape: strip(71.47, -55.15, 77.94, -50.44, 3), y: 14, edge: 'kerb' },
  ],
};
