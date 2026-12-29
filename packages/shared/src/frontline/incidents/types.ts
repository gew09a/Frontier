import type { NodeId, Phase, WildDef } from '../types.ts';

/** Trouble behind the lines (docs/FRONTLINE.md): something begins at a place of the wild, does something while nobody looks after it, and ends when somebody has. Which kinds there are is data (kinds.ts). */
export type TroubleKind = 'rift' | 'den' | 'ruin';
/** Whom one meets there: an enemy by its id, the old beast of the country, or one of those of the country that bite. */
export type Who = string | '@old' | '@pack';
/** What it does to the place beside it: somebody comes at the banner from behind, goods are missing in the morning, a soldier is. */
export type Harm = 'breach' | 'rob' | 'haunt';
/** What everybody who had a hand in it gets: deeds, so much of the land's rarest stuff of one's own kind and of another, and of what lies about. */
export interface TroublePay { deeds: number; best: number; other: number; stuff: number }
export interface StageDef {
  /** On the map and on the board over the place, and what is to be done there. */ name: string; todo: string;
  /** So many people it is made for: fixed, like every number of men in it. */ people: number;
  /** What has to go: each by itself. Metres right of the middle and ahead of it, and which way it looks. */ parts: { who: Who; at: readonly (readonly [x: number, z: number, yaw: number])[] };
  /** Who is about, in groups that fight together, and so far from the middle. */ guards: readonly (readonly Who[])[]; far: number;
  /** Who comes while somebody is at it: so many together, at most so many at once, and how often. */ press: { who: readonly Who[]; men: number; most: number; every: number; /** They go on coming between one part and the next: no breath before it is over. */ on?: true } | null;
  /** Comes out when only so many parts are left, and has to fall as well. */ keeper: { who: Who; left: number } | null;
  does: { harm: Harm; n: number; every: number } | null;
  /** Left alone for so long it is the next stage; or, if there is none, it is over by itself. Null: it stays. */ until: number | null;
  /** Better not alone. */ friends?: true;
  pays: TroublePay;
}
export interface TroubleDef {
  kind: TroubleKind; /** At which places of the wild. */ where: WildDef['kind'];
  /** What the node beside it has to be, and how often it is this one and no other. */ when: readonly Phase[]; share: number;
  /** After it is over, its place rests for so long. */ rest: number;
  /** Whose picture stands for it on the map: an enemy. */ face: string;
  stages: readonly StageDef[];
}
/** One of them. All times are `Troubles.played`: hours in which nobody plays do not count. */
export interface Trouble {
  id: number; kind: TroubleKind; /** The place of the wild, and the node beside it. */ place: string; node: NodeId;
  stage: number; /** So long at this stage without anybody there. */ alone: number;
  /** 1: it stands. 0: broken. */ parts: number[]; keeper: 'none' | 'out' | 'dead';
  /** Last time somebody did something there; null: nobody ever. */ touchedAt: number | null;
  /** When it next does what it does. */ doesAt: number;
  /** Goes up whenever everything there is new again: whoever has fallen before that is not missed. */ turn: number;
  /** Nobody ordered it, or the game master has (master/). */ by: 'land' | 'master';
}
export interface Troubles {
  /** The war's clock when this was last reckoned, and how much of it somebody was playing. */ now: number; played: number;
  /** Not before then the next one begins. */ nextAt: number; list: Trouble[];
  /** Places that rest, until when. */ rest: Record<string, number>;
  ids: number; dice: number;
}
export type TroubleNews =
  | { t: 'begun' | 'grown' | 'keeper' | 'mended'; id: number } | { t: 'broken'; id: number; left: number }
  | { t: 'does'; id: number; harm: Harm } /** `done`: by people. `gone`: by itself. `over`: there is nothing left for it here. */ | { t: 'ended'; id: number; how: 'done' | 'gone' | 'over'; was: Trouble };
