/** Messages about getting around a land this size: waystones, and the tools for whoever builds it. */

export type WorldClientMsg =
  /** From the waystone one is standing at to another one that one has been to. */
  | { t: 'way'; to: string };

export type WorldServerMsg =
  /** Waystones this character has touched, by site id. On joining, and when one is added. `open`: the one they are asking to be taken from. */
  | { t: 'ways'; known: string[]; open?: { npc: number; here: string } };

export type WorldDevCommand =
  /** Onto a flying mount and off it again. `seq`: right after this movement command, so that both sides take off on the same step. Without `on`: the other way round from now. */
  | { k: 'fly'; on?: boolean; seq?: number }
  /** To a region or a site of the continent, by id or by (part of) its name; wherever one is. */
  | { k: 'goto'; to: string }
  /** Somebody who has played up to this level: lessons, talents in one tree, gear, money, and in a country for it. */
  | { k: 'ready'; level: number; tree?: string; /** Stay where one is. */ stay?: boolean }
  /** To this page of a country's thread (`land`, or the one I am in): everything before it behind me, of its level, and before whoever has it. */
  | { k: 'page'; n: number; land?: string }
  /** So many times the experience, until one leaves. */
  | { k: 'xp'; factor: number }
  /** A set piece of Briarvale, now, and me beside it. Without a name: which ones there are. */
  | { k: 'event'; name?: string }
  /** So many soldiers in squads before me, or all of them gone (server/src/dev/army.ts). `come`: they have all seen me. */
  | { k: 'army'; n: number; how?: 'stand' | 'come' | 'away' }
  /** Walking and flying this many times as fast. */
  | { k: 'speed'; factor: number };
