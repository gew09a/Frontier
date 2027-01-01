import { AT_HOME, type ClassId, type SceneId, type ZoneId } from '@frontier/shared';
import { installGameDebug } from './debug/gameDebug.ts';
import { createDevBar, type DevBar } from './debug/devBar.ts';
import { browserName, reportFrames } from './debug/frameLog.ts';
import { createDebugOverlay, type DebugOverlay } from './debug/overlay.ts';
import { ApiError, createAccountApi } from './game/account/api.ts';
import { createAccountFlow, type Front } from './game/account/flow.ts';
import { createOfflineScreen } from './game/account/offline.ts';
import { createShell } from './game/account/shell.ts';
import { createSessionStore } from './game/account/store.ts';
import { whyNotSent } from './game/account/text.ts';
import { createArrival } from './game/arrival.ts';
import { createConnectionNotice } from './game/connectionNotice.ts';
import { adviseGraphics, createCover, hasWebGL2, RELOAD, watchGraphics } from './game/cover.ts';
import { createEntryScreen, rememberCharacter, type EntryScreen } from './game/entry.ts';
import { loadSurfaces } from './render/materials/index.ts';
import { createEntryScene, type Cast, type EntryScene } from './game/entryScene.ts';
import { createGame, type Game } from './game/Game.ts';
import { createGraphicsChoice, offerPotato } from './game/graphicsChoice.ts';
import { anew, reload, wayBack, WORLD_NAME } from './game/looks.ts';
import { asTold } from './game/worlds.ts';
import { createRenewal, scriptOf } from './game/renewal.ts';
import { PLAIN } from './render/graphics.ts';
import { MODELS } from './render/materials/kitPage.ts';
import { dropTicket, readTicket } from './game/arenaBack.ts';
import type { JoinRequest } from './game/Session.ts';
import { readParams } from './game/params.ts';
import { loadSettings } from './game/settings.ts';
import { GAME_VERSION } from './version.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const uiRoot = document.querySelector<HTMLElement>('#ui')!;
const params = readParams(location.search);

let front: Front | null = null;
let backdrop: EntryScene | null = null;
let overlay: DebugOverlay | null = null, devBar: DevBar | null = null;
let entered = false;
/** The line to the server is down, or was a moment ago. */
let lost = false;
/** Whose character is in the world, or on the way there. Null in the sandbox, where there are no accounts. */
let playing: { token: string; characterId: string } | null = null;

const DOWNLOAD_FAILED = 'Parts of the game could not be downloaded. Check your connection and try again.';

if (!hasWebGL2()) {
  document.querySelector('#boot')?.remove();
  createCover(uiRoot).show('This browser cannot draw the game', 'Frontier needs WebGL 2. Turn on "graphics acceleration" in the browser settings, update the graphics driver, or try a current Chrome, Edge or Firefox.', RELOAD);
  throw new Error('no WebGL 2');
}

const settings = loadSettings(), picture = createGraphicsChoice(uiRoot, settings);
const game: Game = createGame({
  canvas, uiRoot, params, settings,
  onStruggling: () => offerPotato(uiRoot, settings, () => entered, () => game.state.self?.combat === true),
  onEntered() {
    entered = true; wayBack.arrived();
    arrival.end();
    travel.hide();
    advice.hide(); picture.show(false);
    front?.entered();
    backdrop?.dispose(); backdrop = null; calling = null;
  },
  onTravel(zone, share) {
    travel.show(zone.name, share < 0.12 ? 'On the road' : `On the road, ${Math.floor(share * 100)}% of the way`);
  },
  onStatus(status, attempt, renewing) {
    if (status === 'reconnecting') lost = true; else if (status === 'open' && lost) { lost = false; renewal.look(); }
    notice.update(status, attempt, entered, renewing);
    if (!entered) front?.status(status, renewing);
  },
  onRefused(message, code) { leave(); picture.show(true); front?.refused(message, code); },
  onLeaveWorld() { leave(); picture.show(true); front?.open(); },
  async onFeedback({ kind, text, about }) {
    if (!playing) return 'This sandbox keeps nothing, so nothing can be sent from here.';
    const { renderer } = game, { token, characterId: character } = playing;
    const machine = { version: GAME_VERSION, browser: browserName(navigator.userAgent), width: renderer.width, height: renderer.height, quality: renderer.bears.quality, style: WORLD_NAME };
    try { await api.feedback(token, { kind, text, about: about && { character, ...about, ...machine } }); return null; } catch (err) { return whyNotSent(err); }
  },
  onToggleDebug: () => { if (overlay) devBar?.show(overlay.toggle()); },
});
const notice = createConnectionNotice(uiRoot), travel = createCover(uiRoot);
/** After an update an open page is the old game: see game/renewal.ts. */
const RENEWED = 'frontier.renewed';
const handedOut = async (): Promise<string> => { const r = await fetch(location.pathname, { cache: 'no-store' }); if (!r.ok) throw new Error(`${r.status}`); return r.text(); };
/** Not into the arms of a server that has just gone: what a browser shows then does not try again by itself. */
const loadAnew = (): void => { handedOut().then(reload, () => { setTimeout(loadAnew, 2000); }); };
const renewal = createRenewal({
  own: scriptOf(document.head.outerHTML + document.body.outerHTML), later: (fn, ms) => { setTimeout(fn, ms); },
  page: handedOut,
  busy: () => {
    const box = document.activeElement, writing = (box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) && box.value !== '';
    return writing || (entered ? game.state.self?.combat === true : playing !== null && front !== null && share > 0 && share < 1);
  },
  memory: { get() { try { return sessionStorage.getItem(RENEWED); } catch { return null; } }, set(s) { try { sessionStorage.setItem(RENEWED, s); return true; } catch { return false; } } },
  renew() {
    if (playing) wayBack.mark();
    createCover(uiRoot).show('The game was updated', entered ? 'Loading the new version. You will be back where you stand.' : 'Loading the new version.');
    setTimeout(loadAnew, 1200);
  },
});
let share = 0;
const arrival = createArrival({ cover: createCover(uiRoot), stage: () => game.stage, share: () => share, hidden: () => document.hidden });
// Thrown out by Back or Reload, or gone by himself: whoever was in the world is in it again as soon as this tab shows the game once more.
window.addEventListener('pagehide', () => wayBack.leaving(entered, playing !== null));
// Kept by the browser just as it was, it has never been away.
window.addEventListener('pageshow', (e) => { if (e.persisted) wayBack.take(); });
window.addEventListener('error', (e) => arrival.failed(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => arrival.failed(e.reason));
// A part of a client that is no longer handed out, because there is a newer one: then this page is out of date as a whole.
window.addEventListener('vite:preloadError', () => renewal.look());
setInterval(() => arrival.check(performance.now()), 1000);
overlay = createDebugOverlay(uiRoot, installGameDebug(game));
devBar = createDevBar(uiRoot, game);
watchGraphics(uiRoot, game.renderer, PLAIN || MODELS ? () => anew(entered) : undefined);
const advice = adviseGraphics(uiRoot, game.renderer.software);

function leave(): void {
  entered = false;
  playing = null;
  arrival.end();
  travel.hide();
  game.leave();
}
/** Where a development scene plays, so that its scenery is the one that gets built. */
const SCENE_ZONE: Readonly<Partial<Record<SceneId, ZoneId>>> = { combat_sandbox: 'sandbox', briarvale: 'briarvale' };
/** Into the world as soon as it is built; the front says how far that is, or what went wrong. */
const enter = (req: JoinRequest, zone: ZoneId): void => {
  arrival.begin();
  game.join(req, params.scene ? SCENE_ZONE[params.scene] ?? 'frontier' : zone, (v) => { share = v; front?.loading(v); }).catch((err: unknown) => { console.error(err); arrival.end(); front?.refused(DOWNLOAD_FAILED, 'download'); });
};
/**
 * Who stands behind the form. The scenery takes about a second to build the first time, so the form
 * is painted before that: something to read and click first, the view a moment later. And not before the pictures of the leaves are
 * there, or for a second or two its trees would be hung with green boards; whoever has a slow line gets them like that after five.
 */
let calling: Cast | null = null;
const cast = (who: Cast): void => {
  if (backdrop) { backdrop.show(who); return; }
  if (calling === null) void Promise.race([loadSurfaces(), new Promise((r) => setTimeout(r, 5000))]).then(() => new Promise((r) => setTimeout(r, 60))).then(() => {
    const c = calling;
    calling = null;
    if (c !== null && !entered) (backdrop ??= createEntryScene(game)).show(c);
  });
  calling = who;
};

/** A server that keeps nothing: a name, a class, and in. */
function createSandboxFront(zone: ZoneId): Front {
  let entry: EntryScreen | null = null;
  const arena = zone === 'proving_pit', shelf = (): Storage => sessionStorage;
  const play = (name: string, classId: ClassId, room?: string) => {
    entry?.busy(true);
    rememberCharacter(name, classId);
    enter({ name, classId, scene: params.scene, ...(room === undefined ? {} : { room }) }, zone);
  };
  const open = () => { entry ??= createEntryScreen({ root: uiRoot, proving: arena, room: params.room, name: params.name, classId: params.classId, onSelect: cast, onPlay: (...how) => { if (arena) dropTicket(shelf); play(...how); } }); };
  let first = true;
  return {
    open() {
      // Whoever was in a match when the server was renewed, or whose hand slipped to Reload, is back in his room at once.
      const back = first && arena && wayBack.take() ? readTicket(shelf) : null;
      if (back) play(back.name, back.kit.classId, back.room); else if (first && params.autojoin) play(params.name ?? 'Wanderer', params.classId ?? 'warrior', params.room ?? undefined); else open();
      first = false;
    },
    entered() { entry?.dispose(); entry = null; },
    refused(message) { open(); entry!.fail(message); },
    loading(share) { entry?.busy(true, share); },
    status(status, renewing) { if (status === 'reconnecting' && !renewing) entry?.fail('Cannot reach the server. Trying again…'); },
  };
}

const api = createAccountApi();
/** Somebody has a character, and it is there. Then nobody has to guess any more. */
let known = false;
const createFront = (ephemeral: boolean, zone: ZoneId): Front => (ephemeral ? createSandboxFront(zone) : createAccountFlow({
  root: uiRoot, api, store: createSessionStore(() => localStorage, () => sessionStorage), cast,
  // Whoever has had the page open since before an update, choosing, gets the new one now, and goes on from here by himself.
  enter: (who, where) => { playing = who; enter({ ...who, scene: params.scene }, where); renewal.look(); },
  prepare: (where) => { known = true; if (!params.scene) game.prepare(where); },
  abort: () => leave(), back: wayBack.take,
}));

/** Development: our own server writes down how smoothly it ran on this machine. Nothing is asked of anybody where it does not want to know. */
function tellFrames(): void {
  const { renderer, state, meter } = game;
  renderer.onGpuTime((ms) => meter.gpu(ms));
  reportFrames(meter, () => {
    const me = state.me;
    if (!me || !entered) return null;
    let players = 0;
    for (const e of state.entities.values()) if (e.kind === 'player') players++;
    return {
      card: renderer.card.slice(0, 160), browser: browserName(navigator.userAgent), width: renderer.width, height: renderer.height, dpr: window.devicePixelRatio, ratio: renderer.pixelRatio, ...renderer.bears, style: WORLD_NAME,
      triangles: renderer.stats.triangles, calls: renderer.stats.drawCalls, living: state.entities.size, players, seen: game.seen, zone: state.zone ?? '', place: state.town ?? state.area ?? state.currentNode ?? '', x: Math.round(me.x), z: Math.round(me.z),
    };
  }, (r) => api.frames(r));
}

/** The Proving Ground plays by the rules of the second world. Whoever opens its page without saying so is sent on; nothing of that is remembered, or the next visit to the game would begin there. */
function toProvingGround(zone: ZoneId): boolean {
  if (zone !== 'proving_pit' || !AT_HOME) return false;
  const url = new URL(location.href); url.searchParams.set('world', 'frontline'); location.replace(url); return true;
}

/** Which kind of server is this? Everything after depends on it, so keep asking until it answers. */
async function start(): Promise<void> {
  let renewing = false;
  const ask = async (): Promise<boolean> => {
    try {
      const info = await api.config(), { ephemeral, startZone, frames } = info;
      if (!asTold(info) || toProvingGround(startZone)) return new Promise(() => {});
      if (frames) tellFrames();
      front = createFront(ephemeral, startZone);
      // While the player finds their password, the world gets built.
      setTimeout(() => { if (params.scene || !known) game.prepare(params.scene ? SCENE_ZONE[params.scene] ?? 'frontier' : startZone); }, 300);
      return true;
    } catch (err) { renewing = err instanceof ApiError && err.code === 'renewing'; return false; }
  };
  if (!(await ask())) {
    cast('everyone');
    const shell = createShell(uiRoot);
    await new Promise<void>((through) => {
      const screen = createOfflineScreen(async () => { const ok = await ask(); if (ok) { screen.dispose(); through(); } return ok; }, renewing);
      shell.show(screen);
    });
    shell.dispose();
  }
  front!.open();
}

game.start();
void start().finally(() => document.querySelector('#boot')?.remove());
