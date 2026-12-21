/**
 * Small DOM toolkit. Writers remember the last value and touch the DOM only when it changes, so
 * components can simply state what they want every frame.
 */
type Props = Partial<Record<string, string | number | boolean>>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', parent?: Element | null, props?: Props): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (props) for (const [k, v] of Object.entries(props)) { if (k === 'text') n.textContent = String(v); else if (v !== false && v !== undefined) n.setAttribute(k, v === true ? '' : String(v)); }
  parent?.appendChild(n);
  return n;
}
export const div = (cls: string, parent?: Element | null, text?: string): HTMLDivElement => {
  const n = h('div', cls, parent);
  if (text !== undefined) n.textContent = text;
  return n;
};

export type Writer<T> = (v: T) => void;

export function textOf(node: Element): Writer<string> {
  const t = document.createTextNode('');
  node.replaceChildren(t);
  let last = '';
  return (v) => { if (v !== last) { last = v; t.data = v; } };
}

/** Formats only when the number changes, so no strings are built on quiet frames. */
export function numberOf(node: Element, format: (v: number) => string): Writer<number> {
  const write = textOf(node);
  let last = NaN;
  return (v) => { if (v !== last) { last = v; write(format(v)); } };
}

export function flagOf(node: Element, cls: string): Writer<boolean> {
  let last = node.classList.contains(cls);
  return (v) => { if (v !== last) { last = v; node.classList.toggle(cls, v); } };
}

export function shownOf(node: HTMLElement): Writer<boolean> {
  let last = !node.hidden;
  return (v) => { if (v !== last) { last = v; node.hidden = !v; } };
}

/** One of several state classes, e.g. is-calm / is-warn. '' for none. */
export function oneOf(node: Element, prefix: string): Writer<string> {
  let last = '';
  return (v) => {
    if (v === last) return;
    if (last) node.classList.remove(prefix + last);
    if (v) node.classList.add(prefix + v);
    last = v;
  };
}

/** Custom property, rounded to `steps` per unit so invisible changes cost nothing. */
export function varOf(node: HTMLElement | SVGElement, name: string, steps = 200): Writer<number> {
  let last = NaN;
  return (v) => { const q = Math.round(v * steps) / steps; if (q !== last) { last = q; node.style.setProperty(name, String(q)); } };
}

export function styleOf(node: HTMLElement, prop: string): Writer<string> {
  let last: string | null = null;
  return (v) => { if (v !== last) { last = v; node.style.setProperty(prop, v); } };
}

/** Position by transform, on whole device pixels so text stays crisp. */
export function placeOf(node: HTMLElement): (x: number, y: number) => void {
  let lx = NaN, ly = NaN;
  return (x, y) => {
    const qx = Math.round(x), qy = Math.round(y);
    if (qx === lx && qy === ly) return;
    lx = qx; ly = qy;
    node.style.transform = `translate3d(${qx}px,${qy}px,0)`;
  };
}

const running = new WeakMap<Element, Animation>();
/** One-shot animation that restarts cleanly. No layout flush, unlike re-adding a class. */
export function animate(node: Element, frames: Keyframe[], ms: number, easing = 'ease-out'): void {
  running.get(node)?.cancel();
  running.set(node, node.animate(frames, { duration: ms, easing }));
}

/** Buttons on the HUD must not take focus: Space is for jumping. */
export function keepFocusOut(node: HTMLElement): void {
  node.addEventListener('mousedown', (e) => { if (e.button !== 1) e.preventDefault(); });
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
