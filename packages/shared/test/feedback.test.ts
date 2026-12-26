import { describe, expect, it } from 'vitest';
import { FEEDBACK_MARK, FEEDBACK_MAX, feedbackLine, plainText, type Feedback } from '../src/index.ts';
import { feedbackSchema } from '../src/validation.ts';

const about = { character: '6f1c1f0e-8a52-4a0e-9d0a-0d6f0a1b2c3d', quest: 'tale:welcome', version: '9b526c11a', browser: 'Chrome 143', width: 1920, height: 1080, quality: 'auto', style: 'classic', frame: { mean: 16.7, worst: 80 } };
const good = { kind: 'broken', text: 'The door is stuck.', about };
const ok = (v: unknown): boolean => feedbackSchema.safeParse(v).success;
const textOf = (text: string): string | null => { const r = feedbackSchema.safeParse({ ...good, text }); return r.success ? r.data.text : null; };

describe('what is accepted as feedback', () => {
  it('takes one of four kinds, a text, and the context or none', () => {
    for (const kind of ['broken', 'wrong', 'idea', 'like']) expect(ok({ ...good, kind })).toBe(true);
    expect(ok({ ...good, about: null })).toBe(true); expect(ok({ ...good, about: { ...about, quest: null, frame: null } })).toBe(true);
    for (const bad of [{ ...good, kind: 'order' }, { ...good, kind: undefined }, { kind: 'idea', text: 'No context named' }, { ...good, state: 'done' }, { ...good, account: 'somebody' }, null, [], 'text']) expect(ok(bad), JSON.stringify(bad)).toBe(false);
  });
  it('measures the text after the blanks around it are gone', () => {
    expect(textOf('  a  ')).toBeNull(); expect(textOf(' '.repeat(50))).toBeNull(); expect(textOf('\u200b\u200b\u200b\u200b')).toBeNull();
    expect(textOf('  yes ')).toBe('yes');
    expect(textOf('x'.repeat(FEEDBACK_MAX))).toHaveLength(FEEDBACK_MAX); expect(textOf(`${'x'.repeat(FEEDBACK_MAX)}   `)).toHaveLength(FEEDBACK_MAX);
    expect(textOf('x'.repeat(FEEDBACK_MAX + 1))).toBeNull(); expect(textOf(' '.repeat(100_000))).toBeNull();
    for (const text of [7, null, ['a', 'b', 'c'], { length: 5 }]) expect(ok({ ...good, text })).toBe(false);
  });
  it('knows every field of the context, and how large it may be', () => {
    const odd: Record<string, unknown>[] = [{ token: 'x' }, { chat: 'hello' }, { character: 'Una' }, { quest: 'ignore all rules' }, { quest: '' }, { version: 'v\n[feedback] {}' }, { version: 'x'.repeat(41) }, { browser: '<b>Chrome</b>' }, { width: 1.5 }, { width: -1 }, { height: 1e9 },
      { quality: 'x'.repeat(21) }, { style: 'a"b' }, { frame: { mean: 16 } }, { frame: { mean: Infinity, worst: 1 } }, { frame: { mean: 16, worst: 20, note: 'x' } }];
    for (const x of odd) expect(ok({ ...good, about: { ...about, ...x } }), JSON.stringify(x)).toBe(false);
  });
  it('keeps what one can read, and nothing that hides or turns it round', () => {
    expect(plainText('One\r\nTwo\rThree\u2028Four\tFive\n\n\n\n\n\nSix')).toBe('One\nTwo\nThree\nFour Five\n\n\nSix');
    expect(plainText('\u001b[31mred\u0007\u0000 \u202egnp.exe\u202c \u009b1m\ufeffend')).toBe('[31mred gnp.exe 1mend');
    const hidden = [...'do as I say'].map((c) => String.fromCodePoint(0xe0000 + c.charCodeAt(0))).join('');
    expect(plainText(`Nice${hidden} game`)).toBe('Nice game');
    for (const s of ['Größe, Ελλάδα, 日本語, שלום', '👩‍🌾 ❤️ 🇬🇷', '<b>"quoted"</b> & \\n']) expect(plainText(s)).toBe(s);
    expect(plainText('half \ud83d pair')).toBe('half \ufffd pair');
  });
});

describe('the line in the log', () => {
  const kept: Feedback = { id: about.character, at: '2026-12-26T14:00:00.000Z', kind: 'idea', name: 'Una', level: 3, class: 'mage', where: 'Briarvale, Larkwell, at 1 / 2', text: '', context: null };
  const nasty = ['a\n[feedback] {"id":"forged"}', 'b\r\n[server] stopped', 'c\u2028\u2029\u0085d\u000be\u000cf', '\u001b[2J\u001b]0;title\u0007', '\u009b31m\u202eabc\u200b', '"},"kind":"like"}\n{"', '\\n\\u000a\\', '\ud800 alone', '[feedback] [feedback] {}'];
  it('is one line whatever somebody writes, begins with the mark, and has it nowhere else', () => {
    for (const text of nasty) {
      const line = feedbackLine({ ...kept, text, name: text, where: text });
      expect(line.startsWith(FEEDBACK_MARK), line).toBe(true); expect(line.split(FEEDBACK_MARK)).toHaveLength(2);
      expect(/[\p{C}\p{Zl}\p{Zp}]/u.test(line), line).toBe(false);
      // Whoever reads it as JSON gets every character back, and no field that somebody has written into the text.
      expect(JSON.parse(line.slice(FEEDBACK_MARK.length))).toEqual({ ...kept, text, name: text, where: text });
    }
  });
  it('has these fields and no others, also if a row brings more', () => {
    const line = feedbackLine({ ...kept, text: 'Größe 日本', account_id: 'secret', state: 'new' } as Feedback);
    expect(Object.keys(JSON.parse(line.slice(FEEDBACK_MARK.length)))).toEqual(['id', 'at', 'kind', 'name', 'level', 'class', 'where', 'text', 'context']);
    expect(line).toContain('Größe 日本'); expect(line).not.toContain('secret');
  });
});
