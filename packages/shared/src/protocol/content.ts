/** Messages of quests in the regions. Joined into the unions in ../protocol.ts. */

export type ContentClientMsg =
  /** Use what a quest has given me on this enemy: nearly beaten, or on its body (see goals of the kind 'useOn'). */
  { t: 'tool'; tale: string; target: number };

export type ContentServerMsg =
  /** Something is going on that I am part of: a place to hold, somebody to walk with. `text` is one line for the tracker, null when it is over. */
  { t: 'scene'; tale: string; text: string | null; /** Where it is, and how far one may go. */ at?: { x: number; z: number; r: number };
    /** Of something that happens to everybody who is there and is no quest: its name, how far it is along, and with the last text how it came out. */
    title?: string; done?: number; of?: number; end?: 'good' | 'bad' };
