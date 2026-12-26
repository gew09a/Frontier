import { div, h } from '../../ui/dom.ts';
import { RENEWING } from '../connectionNotice.ts';
import { button, createLine, type Screen } from './shell.ts';

const RETRY_MS = 5000, RENEWING_RETRY_MS = 1500;

/** Nobody home, or (`renewing`) a server that does not have the world yet. Keeps knocking by itself, and at once when asked. `retry` resolves to true when it got through. */
export function createOfflineScreen(retry: () => Promise<boolean>, renewing = false): Screen & { dispose(): void } {
  const body = div('form');
  h('p', 'form__text', body, { text: renewing ? 'This page carries on by itself.' : 'It may be restarting. This page keeps trying and carries on by itself.' });
  const line = createLine(body);
  const row = div('form__go', body);
  const again = button(row, 'Try now');
  const every = renewing ? RENEWING_RETRY_MS : RETRY_MS;
  let timer = 0, gone = false;
  const attempt = async () => {
    clearTimeout(timer);
    again.disabled = true;
    line.say('Trying…');
    const through = await retry();
    if (through || gone) return;
    again.disabled = false;
    line.say(renewing ? 'Not yet.' : 'Still no answer.');
    timer = window.setTimeout(() => void attempt(), every);
  };
  timer = window.setTimeout(() => void attempt(), every);
  again.addEventListener('click', () => void attempt());
  return { title: renewing ? RENEWING : 'The server is not answering', body, focus: () => again.focus({ preventScroll: true }), dispose() { gone = true; clearTimeout(timer); } };
}
