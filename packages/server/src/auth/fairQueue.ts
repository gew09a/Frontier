/**
 * A waiting line for expensive work that nobody can fill alone. Everybody belongs to a group (the
 * network they come from). Groups take turns, each has only so many places, and when the line is full
 * a newcomer takes the place of whoever came last from the group that has the most.
 */
export interface FairQueueOptions { /** Running at once. */ parallel: number; /** Waiting in all. */ places: number; /** Waiting per group. */ perGroup: number }
export interface FairQueue {
  /** Rejects with Overloaded, without doing the work, when there is no place or it was lost again. */
  run<T>(group: string, work: () => Promise<T>): Promise<T>;
  readonly waiting: number;
}
export class Overloaded extends Error {}

interface Ticket { start(): void; refuse(err: Error): void }

export function createFairQueue({ parallel, places, perGroup }: FairQueueOptions): FairQueue {
  /** In the order of their turns. Never holds an empty group. */
  const groups = new Map<string, Ticket[]>();
  let running = 0, waiting = 0;

  const drop = (group: string, tickets: Ticket[]): Ticket => {
    const last = tickets.pop()!;
    waiting--;
    if (tickets.length === 0) groups.delete(group);
    return last;
  };
  const place = (group: string): Promise<void> => {
    const mine = groups.get(group)?.length ?? 0;
    if (mine >= perGroup) throw new Overloaded('too many from the same network');
    if (waiting >= places) {
      let most: [string, Ticket[]] | null = null;
      for (const g of groups) if (!most || g[1].length > most[1].length) most = g;
      if (!most || most[1].length <= mine + 1) throw new Overloaded('too many at once');
      drop(...most).refuse(new Overloaded('made room for others'));
    }
    return new Promise((resolve, reject) => {
      const tickets = groups.get(group) ?? [];
      tickets.push({ start: resolve, refuse: reject });
      groups.set(group, tickets);
      waiting++;
    });
  };
  /** Whoever finishes hands over its place, so `running` stays as it is. */
  const next = (): void => {
    const turn = groups.entries().next().value;
    if (!turn) { running--; return; }
    const [group, tickets] = turn;
    const first = tickets.shift()!;
    waiting--;
    // To the back of the line, if there is anybody left.
    groups.delete(group);
    if (tickets.length > 0) groups.set(group, tickets);
    first.start();
  };

  return {
    async run(group, work) {
      if (running >= parallel) await place(group); else running++;
      try { return await work(); } finally { next(); }
    },
    get waiting() { return waiting; },
  };
}
