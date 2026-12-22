/** JSON as text somebody edits by hand: where a value stands, and where the typing went wrong. */
export type Path = readonly (string | number)[];
export interface Span { start: number; end: number }
export type ParsedJson = { ok: true; value: unknown; /** The value at that path, or the closest thing around it that exists. */ at(path: Path): Span } | { ok: false; message: string; start: number };

class Slip extends Error { readonly start: number; constructor(message: string, start: number) { super(message); this.start = start; } }
const WORDS: readonly string[] = ['true', 'false', 'null'];

export function parseJson(text: string): ParsedJson {
  const spans = new Map<string, Span>();
  let i = 0;
  const space = () => { while (i < text.length && ' \t\r\n'.includes(text[i]!)) i++; };
  const found = () => (i >= text.length ? 'the end of the text' : text[i] === '\n' ? 'a new line' : `“${text[i]}”`);
  const string = (): string => {
    const from = i++;
    while (i < text.length && text[i] !== '"') { if (text[i] === '\n') throw new Slip('This text has no closing quote.', from); i += text[i] === '\\' ? 2 : 1; }
    if (i >= text.length) throw new Slip('This text has no closing quote.', from);
    i++;
    try { return JSON.parse(text.slice(from, i)) as string; } catch { throw new Slip('This text contains a character that has to be escaped.', from); }
  };
  const value = (path: Path): void => {
    space();
    const start = i, c = text[i];
    if (c === '{') {
      i++; space();
      if (text[i] === '}') i++;
      else for (;;) {
        space();
        if (text[i] !== '"') throw new Slip(text[i] === '}' ? 'There is a comma too many before this bracket.' : `Expected a name in quotes, found ${found()}.`, i);
        const key = string();
        space();
        if (text[i] !== ':') throw new Slip(`Expected a colon after “${key}”, found ${found()}.`, i);
        i++;
        value([...path, key]);
        space();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === '}') { i++; break; }
        throw new Slip(`Expected a comma or a closing bracket, found ${found()}.`, i);
      }
    } else if (c === '[') {
      i++; space();
      if (text[i] === ']') i++;
      else for (let n = 0; ; n++) {
        space();
        if (text[i] === ']') throw new Slip('There is a comma too many before this bracket.', i);
        value([...path, n]);
        space();
        if (text[i] === ',') { i++; continue; }
        if (text[i] === ']') { i++; break; }
        throw new Slip(`Expected a comma or a closing bracket, found ${found()}.`, i);
      }
    } else if (c === '"') string();
    else {
      const word = /^[^\s,\]}:]+/.exec(text.slice(i))?.[0] ?? '';
      if (!WORDS.includes(word) && !/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(word)) throw new Slip(word ? `“${word.slice(0, 24)}” is not a value. Text needs quotes.` : `Expected a value, found ${found()}.`, i);
      i += word.length;
    }
    spans.set(JSON.stringify(path), { start, end: i });
  };
  try {
    value([]);
    space();
    if (i < text.length) throw new Slip(`Nothing may follow the end, found ${found()}.`, i);
    const parsed: unknown = JSON.parse(text);
    return {
      ok: true, value: parsed,
      at(path) { for (let n = path.length; n > 0; n--) { const s = spans.get(JSON.stringify(path.slice(0, n))); if (s) return s; } return spans.get('[]')!; },
    };
  } catch (err) {
    if (err instanceof Slip) return { ok: false, message: err.message, start: Math.min(err.start, text.length) };
    return { ok: false, message: 'This is not valid JSON.', start: 0 };
  }
}

export function lineAt(text: string, offset: number): { line: number; col: number } {
  const before = text.slice(0, offset), nl = before.lastIndexOf('\n');
  return { line: before.split('\n').length, col: offset - nl };
}
export const pathText = (path: Path): string => path.reduce<string>((s, p) => (typeof p === 'number' ? `${s}[${p}]` : s ? `${s}.${p}` : p), '') || 'the whole text';
export const pretty = (v: unknown): string => JSON.stringify(v, null, 2) ?? '';
