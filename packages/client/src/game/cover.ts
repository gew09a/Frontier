/** A sheet over the whole picture that says what is wrong and what happens next. */
export interface Cover {
  show(title: string, detail: string, action?: { label: string; run(): void }): void;
  hide(): void;
}

export function createCover(root: HTMLElement): Cover {
  const el = document.createElement('div');
  el.className = 'cover';
  el.hidden = true;
  el.setAttribute('role', 'alert');
  root.appendChild(el);
  const title = document.createElement('strong'), detail = document.createElement('span'), button = document.createElement('button');
  button.type = 'button';
  el.append(title, detail, button);
  let run: (() => void) | null = null;
  button.addEventListener('click', () => run?.());
  return {
    show(t, d, action) {
      title.textContent = t;
      detail.textContent = d;
      run = action?.run ?? null;
      button.hidden = !action;
      button.textContent = action?.label ?? '';
      el.hidden = false;
    },
    hide() { el.hidden = true; },
  };
}

export const RELOAD = { label: 'Reload the page', run: () => location.reload() };

/** Can this browser draw the game at all? Asked before anything else is built. */
export function hasWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch { return false; }
}

/** Normally the driver is back within a second. After this long the player should not have to guess. */
const PATIENCE_MS = 6000;

/** The graphics card forgot everything: say so while it recovers, and offer a way out if it does not. */
export function watchGraphics(root: HTMLElement, renderer: { onLost: ((lost: boolean) => void) | null }): void {
  const cover = createCover(root);
  let timer = 0;
  renderer.onLost = (lost) => {
    clearTimeout(timer);
    if (!lost) { cover.hide(); return; }
    cover.show('The graphics driver was reset', 'Bringing the picture back. The game goes on meanwhile.');
    timer = window.setTimeout(() => cover.show('The picture did not come back', 'Reload the page to play on. Your character is saved.', RELOAD), PATIENCE_MS);
  };
}
