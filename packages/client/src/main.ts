import type { ClassId } from '@frontier/shared';
import { installGameDebug } from './debug/gameDebug.ts';
import { createDebugOverlay, type DebugOverlay } from './debug/overlay.ts';
import { createAccountApi } from './game/account/api.ts';
import { createAccountFlow, type Front } from './game/account/flow.ts';
import { createOfflineScreen } from './game/account/offline.ts';
import { createShell } from './game/account/shell.ts';
import { createSessionStore } from './game/account/store.ts';
import { createConnectionNotice } from './game/connectionNotice.ts';
import { createEntryScreen, rememberCharacter, type EntryScreen } from './game/entry.ts';
import { createEntryScene, type Cast, type EntryScene } from './game/entryScene.ts';
import { createGame } from './game/Game.ts';
import { readParams } from './game/params.ts';
import { loadSettings } from './game/settings.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const uiRoot = document.querySelector<HTMLElement>('#ui')!;
const params = readParams(location.search);

let front: Front | null = null;
let backdrop: EntryScene | null = null;
let overlay: DebugOverlay | null = null;
let entered = false;

const game = createGame({
  canvas, uiRoot, params, settings: loadSettings(),
  onEntered() {
    entered = true;
    front?.entered();
    backdrop?.dispose(); backdrop = null;
  },
  onStatus(status, attempt) {
    notice.update(status, attempt, entered);
    if (!entered) front?.status(status);
  },
  onRefused(message, code) { leave(); front?.refused(message, code); },
  onLeaveWorld() { leave(); front?.open(); },
  onToggleDebug: () => overlay?.toggle(),
});
const notice = createConnectionNotice(uiRoot);
overlay = createDebugOverlay(uiRoot, installGameDebug(game));

function leave(): void {
  entered = false;
  game.leave();
}
const cast = (who: Cast): void => (backdrop ??= createEntryScene(game)).show(who);

/** A server that keeps nothing: a name, a class, and in. */
function createSandboxFront(): Front {
  let entry: EntryScreen | null = null;
  const play = (name: string, classId: ClassId) => {
    entry?.busy(true);
    rememberCharacter(name, classId);
    game.join({ name, classId, scene: params.scene });
  };
  const open = () => { entry ??= createEntryScreen({ root: uiRoot, name: params.name, classId: params.classId, onSelect: cast, onPlay: play }); };
  let first = true;
  return {
    open() {
      if (first && params.autojoin) play(params.name ?? 'Wanderer', params.classId ?? 'warrior'); else open();
      first = false;
    },
    entered() { entry?.dispose(); entry = null; },
    refused(message) { open(); entry!.fail(message); },
    status(status) { if (status === 'reconnecting') entry?.fail('Cannot reach the server. Trying again…'); },
  };
}

const api = createAccountApi();
const createFront = (ephemeral: boolean): Front => (ephemeral ? createSandboxFront() : createAccountFlow({
  root: uiRoot, api, store: createSessionStore(() => localStorage), cast,
  enter: (who) => game.join({ ...who, scene: params.scene }),
  abort: () => game.leave(),
}));

/** Which kind of server is this? Everything after depends on it, so keep asking until it answers. */
async function start(): Promise<void> {
  const ask = async (): Promise<boolean> => {
    try { front = createFront((await api.config()).ephemeral); return true; } catch { return false; }
  };
  if (!(await ask())) {
    cast('everyone');
    const shell = createShell(uiRoot);
    await new Promise<void>((through) => {
      const screen = createOfflineScreen(async () => { const ok = await ask(); if (ok) { screen.dispose(); through(); } return ok; });
      shell.show(screen);
    });
    shell.dispose();
  }
  front!.open();
}

game.start();
void start();
