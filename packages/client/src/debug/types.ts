import type { CivicAct, DevCommand, FrameReport, WireDungeon, EntityKind, EntityState, InventoryState, NodeId, SceneId, WireCast, WireModifier, WireNode, Known, WireQuest, WireTale, WireSiege, ZoneId } from '@frontier/shared';
import type { ClientEvent, PredictedCast, TownsView, WarView } from '../contracts.ts';

// Types only, so the end-to-end tests can use them without pulling in the client.

export interface DebugEntity {
  id: number; kind: EntityKind; def: string; name: string; level: number;
  x: number; y: number; z: number; yaw: number; speed: number;
  hp: number; maxHp: number; state: EntityState; target: number | null; cast: WireCast | null;
  hostile: boolean; hasView: boolean; lootable: boolean;
  auras: string[];
  meta: Record<string, string | number | boolean | null>;
  /** On which floor, where one lies over another (0: the lowest). */
  sheet: number;
  /** Metres from the player. */
  distance: number;
}

export interface DebugNet {
  connected: boolean;
  ping: number; jitter: number; tick: number; tickRate: number;
  /** Metres between prediction and server, over the last 100 snapshots (5 s). */
  reconError: { last: number; avg: number; max: number };
  corrections: number; correctionsPerSec: number;
  /** Movement commands (1/60 s each) issued so far: the clock of my own movement, whatever the frame rate. */
  commands: number;
  pendingCommands: number; interpDelay: number; bufferDepth: number;
  bytesIn: number; bytesPerSec: number;
}

/** Milliseconds of main-thread work per frame, smoothed. `render` includes waiting for a software GPU. */
export interface DebugCpu { sim: number; actors: number; env: number; modules: number; render: number }

/** Somebody's body in the picture: how far off, how much of it has been woven in, and how many pixels of the window it is high. */
export interface DebugBody { id: number; kind: EntityKind; def: string; distance: number; afar: boolean; there: number; pixels: number; onScreen: boolean; dead: boolean }

/** What `window.__GAME_DEBUG__` offers. Reads are live getters; actions go through the normal intents. */
export interface GameDebug {
  readonly ready: boolean;
  readonly player: {
    id: number; name: string; classId: string | null; level: number;
    x: number; y: number; z: number; yaw: number; hp: number; maxHp: number; resource: number; state: EntityState;
    auras: string[]; combat: boolean; auto: boolean; xp: number; stats: { power: number; armor: number; crit: number } | null;
    /** Node whose influence the player stands in. */
    node: NodeId | null;
    sheet: number;
    /** Position the server last confirmed. */
    server: { x: number; y: number; z: number; sheet: number };
  } | null;
  readonly target: DebugEntity | null;
  readonly inventory: InventoryState | null;
  /** Milliseconds left per ability, only those still cooling down. */
  readonly cooldowns: Record<string, number>;
  readonly gcdRemaining: number;
  readonly cast: PredictedCast | null;
  readonly queued: string | null;
  readonly zone: ZoneId | null;
  /** Inside a dungeon: doors, water, bosses, levers. */
  readonly dungeon: WireDungeon | null;
  /** Server time in ms, as this client reckons it. */
  readonly serverNow: number;
  /** The node the player stands in, as the server last described it. */
  readonly node: (WireNode & { name: string }) | null;
  /** The whole map, by node id; null outside the frontier. */
  readonly world: { day: number; nodes: Record<string, WireNode> } | null;
  /** Briarvale: its quests, what I have been taught, where I have been. */
  readonly vale: { log: readonly WireTale[]; done: readonly string[]; known: Known; seen: readonly string[]; area: string | null };
  /** What lies where on the action bar, 24 places; and the points in my talents. */
  readonly bar: readonly (string | null)[];
  readonly talents: Readonly<Record<string, number>>;
  readonly quests: { log: readonly WireQuest[]; carrying: string | null };
  /** Item uids in the storehouse I have opened; null when none is open. */
  readonly bank: readonly string[] | null;
  /** What F would act on. */
  readonly interactId: number | null;
  /** The siege of the node I stand in, or else the first one going on anywhere. */
  readonly siege: WireSiege | null;
  readonly modifiers: readonly WireModifier[];
  readonly entities: DebugEntity[];
  /** Where on screen the top of an entity's head is, also beyond the edges (0..1 is inside); null behind the camera. */
  headOnScreen(id: number): { x: number; y: number } | null;
  readonly camera: { yaw: number; pitch: number; distance: number; blocked: number };
  /** Everybody the client knows of, also those too far away to be among `entities`. `there` is 0 as long as nothing is drawn of them. */
  readonly bodies: DebugBody[];
  /** How the pictures went since this was last asked (or since the last report, see debug/frameLog.ts). */
  frames(): Pick<FrameReport, 'seconds' | 'frames' | 'median' | 'worst' | 'longest' | 'hitchIn' | 'hitchPart' | 'own' | 'peak' | 'gpu'> | null;
  readonly fps: number;
  readonly frameMs: number;
  /** The graphics card's own time for a picture; 0 where the browser does not say. */
  readonly cardMs: number;
  /** Points of the picture. */
  readonly size: readonly [width: number, height: number];
  readonly cpu: DebugCpu;
  /** How many built things stand within r metres of the player and are drawn. Only in the big land; elsewhere 0. */
  stands(r: number): number;
  /** Bodies made by hand (render/models): here, on their way, and what they take; null where there are none. */
  readonly models: object | null;
  /** What became of each of them, and when: `&diary` in the address (render/models/diary.ts). */
  diary(): object;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly pixelRatio: number;
  /** Height of the land and the buildings against the sky, for each of `columns` columns of the picture (0..1 from the bottom). */
  skyline(columns: number): number[];
  readonly net: DebugNet;
  /** Casts the server refused, with its reason. */
  readonly refusals: readonly { at: number; req: number; reason: string; rolledBack: string | null }[];
  readonly events: readonly { at: number; ev: ClientEvent }[];
  scene(id: SceneId): void;
  dev(cmd: DevCommand): void;
  /** Settlements: what I know of them, which one I stand in, and asking for something. */
  readonly towns: TownsView & { readonly here: string | null };
  readonly war: WarView;
  civic(act: CivicAct): void;
  castAbility(id: string): void;
  setTarget(id: number | null): void;
  targetNearest(): void;
  loot(id: number): void;
  /** Press F on something. */
  interact(id: number): void;
  equip(uid: string): void;
  respawn(): void;
  look(yaw: number, pitch?: number): void;
  /** World-space direction that replaces the keyboard; (0, 0) hands control back. */
  setMove(dx: number, dz: number, up?: number, fast?: boolean): void;
  /** Up on the flying mount, or down from it. */
  fly(on?: boolean): void;
  readonly frozen: boolean;
  /**
   * Hold the picture on the frame that shows the next event of this kind that involves me
   * (optionally of one ability, optionally some ms later), so a test can photograph an impact.
   * null resumes.
   */
  freezeOn(event: ClientEvent['e'] | null, abil?: string, afterMs?: number): void;
  quality(q: 'auto' | 'low' | 'high'): void;
  /** Hold the picture, with the enemies in it or without them: the two compared show how well they stand out. null: go on. */
  still(enemies: boolean | null): void;
  resetNetStats(): void;
  /** The body drawn furthest from where it stands, in the last picture, metres. More than a hand's breadth: somebody has been left behind. */
  readonly astray: { id: number; def: string; m: number };
  /** Where an entity's chest is on screen, in CSS pixels; null when off screen. */
  screenPos(id: number): { x: number; y: number } | null;
}

declare global { interface Window { __GAME_DEBUG__?: GameDebug } }
