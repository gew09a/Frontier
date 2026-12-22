/** Compares two texts line by line for a side-by-side view. Small inputs, so the textbook method will do. */
export interface Row { k: 'same' | 'change' | 'add' | 'del'; a: string | null; b: string | null; /** Line numbers, from 1. */ na: number; nb: number }
export interface Fold { k: 'fold'; n: number }

export function diffRows(before: string, after: string): Row[] {
  const a = before.split('\n'), b = after.split('\n'), w = b.length + 1;
  // lcs[i][j]: longest common run of a[i..] and b[j..].
  const lcs = new Uint16Array((a.length + 1) * w);
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) lcs[i * w + j] = a[i] === b[j] ? lcs[(i + 1) * w + j + 1]! + 1 : Math.max(lcs[(i + 1) * w + j]!, lcs[i * w + j + 1]!);
  const rows: Row[] = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { rows.push({ k: 'same', a: a[i]!, b: b[j]!, na: ++i, nb: ++j }); continue; }
    const gone: number[] = [], come: number[] = [];
    while ((i < a.length || j < b.length) && !(i < a.length && j < b.length && a[i] === b[j])) {
      if (j >= b.length || (i < a.length && lcs[(i + 1) * w + j]! >= lcs[i * w + j + 1]!)) gone.push(i++); else come.push(j++);
    }
    // What was replaced stands beside what replaced it.
    for (let n = 0; n < Math.max(gone.length, come.length); n++) {
      const x = gone[n], y = come[n];
      rows.push({ k: x === undefined ? 'add' : y === undefined ? 'del' : 'change', a: x === undefined ? null : a[x]!, b: y === undefined ? null : b[y]!, na: x === undefined ? 0 : x + 1, nb: y === undefined ? 0 : y + 1 });
    }
  }
  return rows;
}

/** Leaves `around` unchanged lines next to each change and folds the rest away. */
export function foldRows(rows: readonly Row[], around = 2): (Row | Fold)[] {
  const keep = rows.map((_, i) => rows.slice(Math.max(0, i - around), i + around + 1).some((r) => r.k !== 'same'));
  const out: (Row | Fold)[] = [];
  for (let i = 0; i < rows.length;) {
    if (keep[i]) { out.push(rows[i++]!); continue; }
    let n = 0;
    while (i + n < rows.length && !keep[i + n]) n++;
    // Folding a single line hides more than it saves.
    if (n === 1) out.push(rows[i]!); else out.push({ k: 'fold', n });
    i += n;
  }
  return out;
}

/** The part of a changed line that really changed: [same, before, after, same]. */
export function inline(a: string, b: string): [string, string, string, string] {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  // Whole words read better than the letters two words happen to share.
  while (s > 0 && /\w/.test(a[s - 1]!)) s--;
  while (e > 0 && /\w/.test(a[a.length - e]!)) e--;
  return [a.slice(0, s), a.slice(s, a.length - e), b.slice(s, b.length - e), a.slice(a.length - e)];
}
