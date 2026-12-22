import { div, h } from '../../ui/dom.ts';
import { button, createLine, type Screen } from './shell.ts';

const RETRY_MS = 5000;

/** Nobody home. Keeps knocking by itself, and at once when asked. `retry` resolves to true when it got through. */
export function createOfflineScreen(retry: () => Promise<boolean>): Screen & { dispose(): void } {
  const body = div('form');
  h('p', 'form__text', body, { text: 'It may be restarting. This page keeps trying and carries on by itself.' });
  const line = createLine(body);
  const row = div('form__go', body);
  const again = button(row, 'Try now');
  let timer = 0, gone = false;
  const attempt = async () => {
    clearTimeout(timer);
    again.disabled = true;
    line.say('Trying…');
    const through = await retry();
    if (through || gone) return;
    again.disabled = false;
    line.say('Still no answer.');
    timer = window.setTimeout(() => void attempt(), RETRY_MS);
  };
  timer = window.setTimeout(() => void attempt(), RETRY_MS);
  again.addEventListener('click', () => void attempt());
  return { title: 'The server is not answering', body, focus: () => again.focus({ preventScroll: true }), dispose() { gone = true; clearTimeout(timer); } };
}
