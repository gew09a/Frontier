import { describe, expect, it } from 'vitest';
import { dmActionSchema, dmDirectiveSchema, type DMAction, type DMDirective } from '@frontier/shared/dm';
import type { DiffEntry, DirectiveRecord } from '@frontier/shared/admin';
import { ACTION_TYPES, irreversible, LEVERS, passing, sayAction, tidyDirective } from '../src/admin/actions.ts';
import { diffRows, foldRows, inline } from '../src/admin/differ.ts';
import { lineAt, parseJson, pathText, pretty } from '../src/admin/jsonText.ts';
import { AFFIXES, LIMITS, TEMPLATES, TENSIONS } from '../src/admin/limits.ts';
import { takeToken, tokenFromHash } from '../src/admin/token.ts';
import { ago, byPlace, changeText, editsBetween, stateBeforeAfter, trimmedText, valueText, whatMoved } from '../src/admin/words.ts';

const directive = (actions: DMAction[] = [], o: Partial<DMDirective> = {}): DMDirective => ({ version: 1, summary: 'S', tension: 'rising', reasoning: 'R', actions, ...o });
const entry = (path: string, text: string, action = 0, from: DiffEntry['from'] = 0, to: DiffEntry['to'] = 1): DiffEntry => ({ path, from, to, text, action });
const record = (o: Partial<DirectiveRecord> = {}): DirectiveRecord => ({
  id: 'd1', createdAt: '2026-12-22T00:00:00Z', gameDay: 11.4, provider: 'mock', model: null, trigger: 'manual', status: 'PENDING_APPROVAL', revision: 1, directive: directive(), original: directive(),
  trimmed: [], violations: [], diff: [], snapshotId: 's', decidedBy: null, decidedAt: null, note: null, ...o,
});

describe('the form against the real schema', () => {
  /** A valid action of each kind to vary one field at a time. */
  const good: Record<string, DMAction> = Object.fromEntries(ACTION_TYPES.map((t) => {
    const a = { ...LEVERS[t].blank('stonewake') } as Record<string, unknown>;
    for (const f of LEVERS[t].fields) if (f.k === 'text') a[f.key] = 'x'.repeat(f.min);
    return [t, a as DMAction];
  }));
  it('covers every lever, and starts each from something valid', () => {
    expect([...ACTION_TYPES].sort()).toEqual(dmActionSchema.options.map((o) => o.shape.type.value).sort());
    for (const a of Object.values(good)) expect(dmActionSchema.safeParse(a).success, a.type).toBe(true);
    for (const t of ACTION_TYPES) expect(Object.keys(good[t]!).sort()).toEqual(['type', ...LEVERS[t].fields.map((f) => f.key)].sort());
  });
  it('lets exactly as much through as the schema does', () => {
    const ok = (t: string, key: string, v: unknown) => dmActionSchema.safeParse({ ...good[t], [key]: v }).success;
    for (const t of ACTION_TYPES) for (const f of LEVERS[t].fields) {
      if (f.k === 'text') expect([f.min, f.max, f.max + 1].map((n) => ok(t, f.key, 'x'.repeat(n))).concat(ok(t, f.key, 'x'.repeat(f.min - 1))), `${t}.${f.key}`).toEqual([true, true, false, false]);
      if (f.k === 'slider') expect([ok(t, f.key, f.min), ok(t, f.key, f.max), ok(t, f.key, f.min - 0.01), ok(t, f.key, f.max + 0.01)], `${t}.${f.key}`).toEqual([true, true, false, false]);
      if (f.k === 'level') expect([ok(t, f.key, 1), ok(t, f.key, f.words.length), ok(t, f.key, 0), ok(t, f.key, f.words.length + 1)]).toEqual([true, true, false, false]);
      if (f.k === 'choice') { for (const o of f.options) expect(ok(t, f.key, o.id)).toBe(true); expect(ok(t, f.key, 'nope')).toBe(false); }
    }
    const d = (o: object) => dmDirectiveSchema.safeParse({ ...directive(), ...o }).success;
    expect([d({ summary: 'x'.repeat(LIMITS.summary[1]) }), d({ summary: 'x'.repeat(LIMITS.summary[1] + 1) }), d({ reasoning: 'x'.repeat(LIMITS.reasoning[1]) }), d({ reasoning: 'x'.repeat(LIMITS.reasoning[1] + 1) })]).toEqual([true, false, true, false]);
    const some = (n: number) => d({ actions: Array.from({ length: n }, () => good.publish_rumor) });
    expect([some(LIMITS.actions[1]), some(LIMITS.actions[1] + 1)]).toEqual([true, false]);
  });
  it('knows all the words the schema knows', () => {
    const options = (t: string, key: string) => (dmActionSchema.options.find((o) => o.shape.type.value === t)!.shape as unknown as Record<string, { options: string[] }>)[key]!.options;
    expect(options('set_mob_affix', 'affix')).toEqual([...AFFIXES]);
    expect(options('spawn_siege_quest', 'template')).toEqual([...TEMPLATES]);
    expect(dmDirectiveSchema.shape.tension.options).toEqual([...TENSIONS]);
  });
});

describe('plain English', () => {
  it('says what each action does, and never trips over nonsense', () => {
    expect(sayAction({ type: 'declare_siege', node: 'stonewake', intensity: 2, reason: 'x' })).toBe('Declare a siege on Stonewake, intensity 2 of 3');
    expect(sayAction({ type: 'move_forces', from: 'cinder_throne', to: 'grimwatch', strength: 2 })).toBe('Send forces from the Cinder Throne to Grimwatch, strength 2 of 3');
    expect(sayAction({ type: 'burn_everything' } as unknown as DMAction)).toBe('burn_everything');
    expect(sayAction({ type: 'set_mob_affix' } as unknown as DMAction)).toBe('set_mob_affix');
  });
  it('restates everything that cannot be taken back, and only that', () => {
    const d = directive([{ type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'x' }, { type: 'upgrade_stronghold', node: 'broken_spire' }, { type: 'set_mob_affix', node: 'highmoor', affix: 'swift', days: 2 }, { type: 'publish_rumor', node: 'highmoor', text: 'Smoke.' }]);
    const list = irreversible(d);
    expect(list).toHaveLength(3);
    expect(list[0]).toMatch(/siege of Stonewake begins now/);
    expect(list[1]).toMatch(/Broken Spire grows by one level/);
    expect(list[2]).toContain('“Smoke.”');
    expect(passing(d)).toBe(1);
  });
  it('groups changes by place, in the order of the directive', () => {
    const d = directive([{ type: 'build_stronghold', node: 'ashen_ford' }, { type: 'publish_rumor', node: 'millbrook', text: 'x' }]);
    const g = byPlace([entry('nodes.ashen_ford.owner', 'Ashen Ford: falls'), entry('rumors', 'People talk', 1), entry('nodes.ashen_ford.stronghold', 'Ashen Ford: an Outpost')], d);
    expect(g.map((x) => [x.place, x.changes.length])).toEqual([['ashen_ford', 2], ['millbrook', 1]]);
    expect(changeText(g[0]!.changes[1]!, 'ashen_ford')).toBe('An Outpost');
    expect(byPlace([entry('clock', 'x', 7)], d)[0]!.place).toBeNull();
    // As the server writes them.
    const w = directive([{ type: 'move_forces', from: 'broken_spire', to: 'stonewake', strength: 2 }, { type: 'set_mob_affix', node: 'highmoor', affix: 'swift', days: 2 }, { type: 'spawn_world_boss', node: 'ashen_ford', name: 'Gorm' }]);
    expect(byPlace([entry('modifiers.patrol:broken_spire:stonewake', 'a'), entry('modifiers.affix:highmoor', 'b', 1), entry('modifiers.boss', 'c', 2), entry('sieges.millbrook.quests.supply', 'd')], w).map((x) => x.place)).toEqual(['stonewake', 'highmoor', 'ashen_ford', 'millbrook']);
    expect(valueText('sieges.millbrook', 'broken_spire')).toBe('');
  });
  it('shows each touched fact once, as it was before the first action and after the last', () => {
    const p = 'nodes.stonewake.pressure';
    expect(stateBeforeAfter([entry(p, 'a', 0, 10, 34), entry('sieges.stonewake', 'b', 1, null, 'broken_spire'), entry(p, 'c', 2, 34, 58)]))
      .toEqual({ before: { [p]: 10, 'sieges.stonewake': null }, after: { [p]: 58, 'sieges.stonewake': 'broken_spire' } });
  });
  it('names values instead of numbers', () => {
    expect([valueText('nodes.x.stronghold', 1), valueText('nodes.x.tier', 2), valueText('nodes.x.owner', 'ai'), valueText('sieges.x', null), valueText('a.b', { c: 1 }), valueText('a.pressure', 12.3456)]).toEqual(['Outpost', 'Town', 'Enemy', 'None', '', '12.35']);
  });
  it('tells what the guardrails took out, each action once', () => {
    const original = directive([{ type: 'publish_rumor', node: 'millbrook', text: 'x' }, { type: 'declare_siege', node: 'stonewake', intensity: 3, reason: 'x' }, { type: 'spawn_siege_quest', node: 'stonewake', template: 'supply', title: 'Grain', flavor: 'x' }]);
    const t = trimmedText({ original, trimmed: [{ index: 1, action: 'declare_siege', rule: 'a', message: 'Too soon.' }, { index: 1, action: 'declare_siege', rule: 'b', message: 'Too big.' }, { index: 1, action: 'spawn_siege_quest', rule: 'c', message: 'No siege.' }] });
    expect(t).toEqual([{ text: 'Declare a siege on Stonewake, intensity 3 of 3', reasons: ['Too soon.', 'Too big.'] }, { text: 'Offer a siege quest in Stonewake: “Grain”', reasons: ['No siege.'] }]);
  });
  it('tells time roughly', () => {
    const now = Date.parse('2026-12-22T12:00:00Z');
    expect(['2026-12-22T11:59:50Z', '2026-12-22T11:52:00Z', '2026-12-22T07:00:00Z', '2026-12-19T12:00:00Z'].map((t) => ago(t, now))).toEqual(['just now', '8 min ago', '5 h ago', '3 days ago']);
  });
});

describe('what moved while reading', () => {
  const seen = record({ directive: directive([{ type: 'build_stronghold', node: 'ashen_ford' }]), diff: [entry('nodes.ashen_ford.stronghold', 'An Outpost at Ashen Ford')] });
  it('is nothing when nothing did', () => expect(whatMoved(seen, structuredClone(seen))).toBeNull());
  it('tells somebody else\'s edit in sentences', () => {
    const m = whatMoved(seen, { ...seen, revision: 2, directive: directive([{ type: 'publish_rumor', node: 'highmoor', text: 'Smoke.' }], { tension: 'breather' }) })!;
    expect(m.title).toMatch(/version 1 is now 2/);
    expect(m.lines).toEqual(['Tension: Rising became Breather', 'No longer: Build an Outpost at Ashen Ford', 'New: Spread a rumor about Highmoor: “Smoke.”']);
  });
  it('tells when the world made it impossible, or changed what it would do', () => {
    const v = { index: 0, action: 'build_stronghold' as const, rule: 'x', message: 'Players hold Ashen Ford.' };
    expect(whatMoved(seen, { ...seen, violations: [v], diff: [] })!.lines).toEqual(['Now blocked: Players hold Ashen Ford.', 'No longer: An Outpost at Ashen Ford']);
    expect(whatMoved({ ...seen, violations: [v] }, seen)!.lines).toEqual(['No longer a problem: Players hold Ashen Ford.']);
  });
  it('does not nag about numbers that creep by themselves', () => {
    const at = (n: number) => entry('nodes.stonewake.pressure', `Stonewake: enemy pressure rises from ${n} to ${n + 24} of 100.`, 0, n, n + 24);
    expect(whatMoved({ ...seen, diff: [at(62)] }, { ...seen, diff: [at(63)] })).toBeNull();
    expect(whatMoved({ ...seen, diff: [at(62)] }, { ...seen, diff: [] })).not.toBeNull();
  });
  it('tells when somebody has already decided', () => expect(whatMoved(seen, { ...seen, status: 'REJECTED', decidedBy: 'admin', note: 'Not tonight' })).toEqual({ title: 'This is no longer open: rejected by admin', lines: ['Not tonight'] }));
  it('admits to changes too small for a sentence', () => expect(editsBetween(directive([{ type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'a' }]), directive([{ type: 'declare_siege', node: 'stonewake', intensity: 1, reason: 'b' }]))).toEqual(['Details or the order of the actions changed']));
});

describe('JSON by hand', () => {
  const text = pretty({ a: [{ b: 1 }, { b: 'x"y' }], c: null });
  it('finds the value an error is about, or what is around it', () => {
    const p = parseJson(text);
    if (!p.ok) throw new Error(p.message);
    const cut = (path: (string | number)[]) => { const s = p.at(path); return text.slice(s.start, s.end); };
    expect(p.value).toEqual({ a: [{ b: 1 }, { b: 'x"y' }], c: null });
    expect(cut(['a', 1, 'b'])).toBe('"x\\"y"');
    expect(cut(['a', 0, 'missing'])).toBe('{\n      "b": 1\n    }');
    expect(cut([])).toBe(text);
    expect(pathText(['a', 1, 'b'])).toBe('a[1].b');
  });
  it('points at the slip, in words', () => {
    const slip = (t: string) => { const p = parseJson(t); return p.ok ? 'fine' : [p.message, lineAt(t, p.start)]; };
    expect(slip('{\n  "a": 1,\n}')).toEqual(['There is a comma too many before this bracket.', { line: 3, col: 1 }]);
    expect(slip('{ "a" 1 }')).toEqual(['Expected a colon after “a”, found “1”.', { line: 1, col: 7 }]);
    expect(slip('{ "a": hello }')).toEqual(['“hello” is not a value. Text needs quotes.', { line: 1, col: 8 }]);
    expect(slip('{ "a": "x }')).toEqual(['This text has no closing quote.', { line: 1, col: 8 }]);
    expect(slip('[1, 2')).toEqual(['Expected a comma or a closing bracket, found the end of the text.', { line: 1, col: 6 }]);
    expect(slip('')).toEqual(['Expected a value, found the end of the text.', { line: 1, col: 1 }]);
    expect(slip('{} x')).toEqual(['Nothing may follow the end, found “x”.', { line: 1, col: 4 }]);
  });
  it('agrees with the real parser about what is JSON', () => {
    for (const t of ['1', '-0.5e3', '01', '"\\u0041"', '"\\x"', '[]', '[,]', '{"a":1,"a":2}', 'nul', ' true ', '{"a":[[],{}]}', '"a\tb"', '+1', '[1 2]']) {
      let real = true;
      try { JSON.parse(t); } catch { real = false; }
      expect(parseJson(t).ok, t).toBe(real);
    }
  });
  it('writes the same directive the same way, whatever order the keys came in', () => {
    const a = tidyDirective({ actions: [{ node: 'stonewake', intensity: 1, type: 'declare_siege', reason: 'x' }], tension: 'rising', reasoning: 'R', summary: 'S', version: 1 });
    expect(pretty(a)).toBe(pretty(tidyDirective(directive([{ type: 'declare_siege', reason: 'x', node: 'stonewake', intensity: 1 }]))));
    expect(Object.keys(a)).toEqual(['version', 'summary', 'tension', 'reasoning', 'actions']);
  });
});

describe('the differ', () => {
  it('puts what was replaced beside what replaced it', () => {
    const rows = diffRows('a\nb\nc\nd', 'a\nB\nc\nd\ne');
    expect(rows.map((r) => [r.k, r.a, r.b])).toEqual([['same', 'a', 'a'], ['change', 'b', 'B'], ['same', 'c', 'c'], ['same', 'd', 'd'], ['add', null, 'e']]);
    expect(diffRows('x', 'x').every((r) => r.k === 'same')).toBe(true);
  });
  it('gives back both texts, whatever they are', () => {
    const texts = ['', 'a', 'a\nb', 'b\na', 'a\na\nb\nc', 'c\nb\na\na', '\n\n', 'x\ny\nz\na'];
    for (const a of texts) for (const b of texts) {
      const rows = diffRows(a, b);
      expect(rows.filter((r) => r.a !== null).map((r) => r.a).join('\n')).toBe(a);
      expect(rows.filter((r) => r.b !== null).map((r) => r.b).join('\n')).toBe(b);
    }
  });
  it('folds what did not change, but no single line', () => {
    const lines = Array.from({ length: 20 }, (_, i) => String(i)), b = [...lines]; b[10] = 'X';
    expect(foldRows(diffRows(lines.join('\n'), b.join('\n'))).map((r) => (r.k === 'fold' ? r.n : r.b))).toEqual([8, '8', '9', 'X', '11', '12', 7]);
    const c = [...lines]; c[3] = 'X';
    expect(foldRows(diffRows(lines.join('\n'), c.join('\n')))[0]).toMatchObject({ k: 'same', a: '0' });
  });
  it('marks whole words', () => expect(inline('"intensity": 1,', '"intensity": 2,')).toEqual(['"intensity": ', '1', '2', ',']));
});

describe('the token', () => {
  it('moves from the link to the session and out of sight', () => {
    const kept = new Map<string, string>(), urls: string[] = [];
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } };
    const history = { replaceState: (_a: unknown, _b: string, url?: string | URL | null) => { urls.push(String(url)); } };
    expect(takeToken({ hash: '#token=a%2Bb', pathname: '/admin.html', search: '?x=1' }, history, store)).toBe('a+b');
    expect(urls).toEqual(['/admin.html?x=1']);
    expect(takeToken({ hash: '', pathname: '/admin.html', search: '' }, history, store)).toBe('a+b');
    expect([tokenFromHash('#token='), tokenFromHash('#other=1'), tokenFromHash('')]).toEqual([null, null, null]);
  });
});
