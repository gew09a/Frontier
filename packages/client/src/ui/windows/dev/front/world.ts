import type { DevCommand } from '@frontier/shared';
import { powerOf } from '@frontier/shared/frontline';
import type { Ui } from '../../../ui.ts';
import { button, choice, group, number, steps, sure, type Choice } from '../kit.ts';
import { nodeChoice } from './places.ts';

/** Whoever is called up here has a power and no level: 90 to 180. */
export const POWERS_OF_FOES: Choice = Array.from({ length: 10 }, (_, i) => [String(11 + i), String(powerOf(11 + i))] as const);
type War = Extract<DevCommand, { k: 'node' | 'war' | 'post' | 'deep' | 'trouble' }>;
/** Of a place: what its button says, and what the same would be in the chat. */
export const AT_PLACE: readonly (readonly [text: string, cmd: (id: string, n: number) => War])[] = [
  ['Ours', (id) => ({ k: 'node', do: 'phase', id, to: 'front' })], ['The Vhar\'s', (id) => ({ k: 'node', do: 'phase', id, to: 'enemy' })],
  ['All before it ours', (id) => ({ k: 'war', do: 'before', id })], ['Its camps fall', (id) => ({ k: 'node', do: 'camps', id })], ['Our siege camp', (id) => ({ k: 'node', do: 'siege', id, n: 3 })], ['Its captain falls', (id) => ({ k: 'node', do: 'captain', id })],
  ['The Vhar attack it', (id, n) => ({ k: 'war', do: 'attack', id, n })],
];
/** Of the nearest outpost of the front. */
export const AT_POST: readonly (readonly [text: string, cmd: (n: number) => War])[] = [
  ['Ours', () => ({ k: 'post', do: 'ours' })], ['The Vhar\'s', () => ({ k: 'post', do: 'them' })], ['Nobody\'s', () => ({ k: 'post', do: 'none' })], ['One stage more', () => ({ k: 'post', do: 'grow' })],
  ['The Vhar attack it', (n) => ({ k: 'post', do: 'attack', n })], ['Shut in their nearest place', () => ({ k: 'post', do: 'ring' })], ['They push back here', () => ({ k: 'post', do: 'push', n: 12 })], ['What they make of our push', () => ({ k: 'post', do: 'push' })],
];
export const BEHIND: readonly (readonly [text: string, cmd: (n: number) => War])[] = [
  ['On', () => ({ k: 'deep', do: 'on' })], ['Off', () => ({ k: 'deep', do: 'off' })], ['Alarm', (n) => ({ k: 'deep', do: 'alarm', n })], ['The nearest runs for help', () => ({ k: 'deep', do: 'run' })],
  ['What hides me here', () => ({ k: 'deep', do: 'hide' })], ['What I would lose', () => ({ k: 'deep', do: 'trip' })], ['I die here', () => ({ k: 'deep', do: 'die' })],
];
export const WAR_GATE: readonly (readonly [text: string, cmd: () => War])[] = [['Open the nearest', () => ({ k: 'trouble', do: 'open', id: 'rift' })], ['It grows', () => ({ k: 'trouble', do: 'grow' })], ['It ends', () => ({ k: 'trouble', do: 'end' })]];

/** The war itself: for a server that runs for building the game, where the server answers these (dev/own.ts). */
export function warGroups(ui: Ui, page: HTMLElement): void {
  const send = (cmd: DevCommand): void => ui.g.intents.dev(cmd);
  const a = group(page, 'A place in the war'), place = choice(a, 'Place', nodeChoice(), nodeChoice()[1]![0]), men = number(a, 'Attackers', 1, 40, 8);
  for (const [text, cmd] of AT_PLACE) button(a, text, () => send(cmd(place.value, men.value)), true);
  const b = group(page, 'The war'), alert = number(b, 'Alert, 0 to 100', 0, 100, 60);
  button(b, 'Set the alert', () => send({ k: 'war', do: 'alert', n: alert.value }), true);
  button(b, 'Ambush a wagon', () => send({ k: 'war', do: 'raid' }), true);
  const pace = steps(b, 'Clock of the war', [1, 5, 10, 30, 60], (n) => { send({ k: 'war', do: 'fast', n }); pace.show(n); });
  sure(b, 'Begin the war anew', 'Everything lost?', () => { send({ k: 'war', do: 'reset' }); pace.show(1); });
  const c = group(page, 'The nearest outpost'), many = number(c, 'Attackers', 1, 99, 6);
  for (const [text, cmd] of AT_POST) button(c, text, () => send(cmd(many.value)), true);
  const d = group(page, 'Behind the lines'), seen = number(d, 'Of us seen', 1, 20, 1);
  for (const [text, cmd] of BEHIND) button(d, text, () => send(cmd(seen.value)), true);
  const e = group(page, 'War gate');
  for (const [text, cmd] of WAR_GATE) button(e, text, () => send(cmd()), true);
}
