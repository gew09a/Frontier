import type { ClassId } from '@frontier/shared';
import { installGameDebug } from './debug/gameDebug.ts';
import { createDebugOverlay, type DebugOverlay } from './debug/overlay.ts';
import { createConnectionNotice } from './game/connectionNotice.ts';
import { createEntryScreen, rememberCharacter, type EntryScreen } from './game/entry.ts';
import { createEntryScene, type EntryScene } from './game/entryScene.ts';
import { createGame } from './game/Game.ts';
import { readParams } from './game/params.ts';
import { loadSettings } from './game/settings.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const uiRoot = document.querySelector<HTMLElement>('#ui')!;
const params = readParams(location.search);

let entry: EntryScreen | null = null;
let backdrop: EntryScene | null = null;
let overlay: DebugOverlay | null = null;
let entered = false;

const game = createGame({
  canvas, uiRoot, params, settings: loadSettings(),
  onEntered() {
    entered = true;
    entry?.dispose(); entry = null;
    backdrop?.dispose(); backdrop = null;
  },
  onStatus: (status, attempt) => {
    notice.update(status, attempt, entered);
    if (!entered && status === 'reconnecting') entry?.fail('Cannot reach the server. Trying again…');
  },
  onRefused(message) {
    if (!entry) showEntry(params.name, params.classId);
    entry?.fail(message);
  },
  onToggleDebug: () => overlay?.toggle(),
});
const notice = createConnectionNotice(uiRoot);
overlay = createDebugOverlay(uiRoot, installGameDebug(game));

function play(name: string, classId: ClassId): void {
  entry?.busy(true);
  rememberCharacter(name, classId);
  game.join({ name, classId, scene: params.scene });
}

function showEntry(name: string | null, classId: ClassId | null): void {
  const scene = (backdrop ??= createEntryScene(game));
  entry = createEntryScreen({ root: uiRoot, name, classId, onSelect: (id) => scene.show(id), onPlay: play });
}

if (params.autojoin) play(params.name ?? 'Wanderer', params.classId ?? 'warrior');
else showEntry(params.name, params.classId);
game.start();
