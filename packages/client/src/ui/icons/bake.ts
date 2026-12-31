/**
 * A weathered drawing is light and noise worked out anew whenever it is painted, and under a running cooldown that is every frame. So each one is
 * painted once, in a quiet moment, and from then on it is a picture like any other. If that fails, it stays the drawing it was.
 */
/** As wide as the bar shows one, on this screen, and a little more. */
const WIDE = Math.min(160, Math.max(96, Math.ceil(56 * (globalThis.devicePixelRatio || 1))));
const queue: { uri: string; rule: CSSStyleRule }[] = [];
let busy = false, desk: CanvasRenderingContext2D | null = null;

const quiet = (f: () => void): void => { if (typeof requestIdleCallback === 'function') requestIdleCallback(f, { timeout: 400 }); else setTimeout(f, 30); };
const opened = async (src: string): Promise<HTMLImageElement> => { const i = new Image(); i.src = src; await i.decode(); return i; };

async function next(): Promise<void> {
  const job = queue.shift();
  if (!job) { busy = false; return; }
  try {
    const drawing = await opened(job.uri.slice(5, -2).replace(/'/g, '%27'));
    if (!desk) { const c = document.createElement('canvas'); c.width = c.height = WIDE; desk = c.getContext('2d', { willReadFrequently: true })!; }
    desk.clearRect(0, 0, WIDE, WIDE); desk.drawImage(drawing, 0, 0, WIDE, WIDE);
    const url = desk.canvas.toDataURL('image/webp', 0.92);
    // Opened before it is shown, or the icon would blink.
    await opened(url);
    job.rule.style.backgroundImage = `url("${url}")`;
  } catch { /* It stays a drawing. */ }
  quiet(() => { void next(); });
}
/** `rule` shows `uri`, a drawing, now; soon it shows the picture of it. */
export function bake(uri: string, rule: CSSStyleRule): void {
  if (typeof Image === 'undefined') return;
  queue.push({ uri, rule });
  if (!busy) { busy = true; quiet(() => { void next(); }); }
}
