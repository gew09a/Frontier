import type { Part, Ui } from '../ui.ts';
import type { InterruptWatch } from '../parts/interrupt.ts';
import { createBoard } from './board.ts';
import { createRaid } from './raid.ts';
import { createReport } from './report.ts';
import { createRivals } from './rivals.ts';
import { createProvingWindow } from './window.ts';
import '../css/proving.css';

/** Everything the HUD has for the Proving Ground. Elsewhere none of it is ever seen: the server does not say a word about a match there. */
export function createProving(ui: Ui, interrupt: InterruptWatch): Part[] {
  createProvingWindow(ui);
  let met = false;
  // Whoever comes in for the first time sees at once what there is to choose.
  ui.on('local:proving', () => { if (!met) { met = true; if (ui.g.state.proving?.s.phase === 'waiting') ui.windows.toggle('proving', true); } });
  return [createBoard(ui), createRivals(ui, interrupt), createRaid(ui), createReport(ui)];
}
