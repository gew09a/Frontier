import type { Issue } from './api.ts';
import { button, div, h } from './kit.ts';
import { lineAt, parseJson, pathText, type ParsedJson } from './jsonText.ts';

export interface JsonTab {
  load(text: string): void;
  judge(issues: readonly Issue[]): void;
  focus(): void;
}

/** The directive as raw text, with every complaint pointing at the line it is about. */
export function createJsonTab(mount: HTMLElement, changed: (p: ParsedJson) => void): JsonTab {
  const el = div('js', mount);
  const box = div('js__box', el), lines = div('js__n', box);
  lines.setAttribute('aria-hidden', 'true');
  const area = h('textarea', 'js__t', box, { spellcheck: 'false', wrap: 'off', 'aria-label': 'Directive as JSON', autocapitalize: 'off', autocomplete: 'off' });
  const list = h('ul', 'js__e', el, { 'aria-label': 'Problems' });
  let parsed: ParsedJson = parseJson('null'), count = 0;

  const show = (problems: { at: number; end: number; where: string; message: string }[]) => {
    const bad = new Set(problems.map((x) => lineAt(area.value, x.at).line));
    const n = area.value.split('\n').length;
    if (n !== count) { count = n; lines.replaceChildren(...Array.from({ length: n }, (_, i) => h('div', '', null, { text: String(i + 1) }))); }
    for (let i = 0; i < n; i++) lines.children[i]!.className = bad.has(i + 1) ? 'is-bad' : '';
    list.replaceChildren();
    for (const x of problems) {
      const li = h('li', '', list), at = lineAt(area.value, x.at);
      button(`Line ${at.line}`, 'b--link', li, () => {
        area.focus();
        area.setSelectionRange(x.at, x.end);
        area.scrollTop = Math.max(0, (at.line - 4) * 20);
      });
      if (x.where) h('code', '', li, { text: x.where });
      h('span', '', li, { text: x.message });
    }
    if (problems.length) area.setAttribute('aria-invalid', 'true'); else area.removeAttribute('aria-invalid');
  };
  const read = () => {
    parsed = parseJson(area.value);
    show(parsed.ok ? [] : [{ at: parsed.start, end: Math.min(area.value.length, parsed.start + 1), where: '', message: parsed.message }]);
  };
  area.addEventListener('scroll', () => { lines.scrollTop = area.scrollTop; });
  area.addEventListener('input', () => { read(); changed(parsed); });
  return {
    load(text) { area.value = text; area.scrollTop = 0; read(); },
    judge(issues) {
      const now = parsed;
      if (!now.ok) return;
      show(issues.map((x) => { const s = now.at(x.path); return { at: s.start, end: s.end, where: pathText(x.path), message: x.message }; }));
    },
    focus() { area.focus({ preventScroll: true }); },
  };
}
