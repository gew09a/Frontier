/**
 * The HUD: DOM over the canvas. Reads ClientState and the event bus, acts only through Intents.
 *
 * Layers, bottom to top:
 *   world    nameplates, floating numbers, screen edges (positions come from the 3D scene)
 *   dock     everything pinned to the screen: unit frames, hotbar, cast bar, chat, notices
 *   windows  character, bag, loot, settings
 *   over     death overlay, tooltips
 *
 * Mounting points for later milestones. They are empty, already placed, and scale with the HUD.
 * Fill them from a part of your own; do not move them.
 *   #hud-banner   top centre, 560 px wide. M4 node banner, M5 siege meter. The zone card and
 *                 notices sit below it and move down when it has content.
 *   #hud-quests   right edge, below the ping readout, 270 px wide. M4 quest tracker.
 *   #hud-map      full-screen sheet in the window layer. M4 world map: register it with
 *                 ui.windows.create({ id: 'map', ... }) and add KeyM to UI_KEYS and keys.ts.
 */
import type { ClientEvent, ClientEventOf, CreateModule, GameModule } from '../contracts.ts';
import { createBindings } from '../input/bindings.ts';
import './css/base.css';
import './css/frames.css';
import './css/hotbar.css';
import './css/world.css';
import './css/notices.css';
import './css/windows.css';
import { div, flagOf } from './dom.ts';
import { installIcons } from './icons/index.ts';
import { installKeys } from './keys.ts';
import { keyLabel } from './logic/format.ts';
import { createAnnouncer } from './parts/announce.ts';
import { createCastBar } from './parts/castBar.ts';
import { createChat } from './parts/chat.ts';
import { createCombatText } from './parts/combatText.ts';
import { createDeath } from './parts/death.ts';
import { createHotbar } from './parts/hotbar.ts';
import { createInterruptWatch } from './parts/interrupt.ts';
import { createNameplates } from './parts/nameplates.ts';
import { createPerf } from './parts/perf.ts';
import { createPlayerFrame } from './parts/playerFrame.ts';
import { createPrompt } from './parts/prompt.ts';
import { createScreenEdge } from './parts/screenEdge.ts';
import { createTargetFrame } from './parts/targetFrame.ts';
import { createTips } from './parts/tooltip.ts';
import { createXpBar } from './parts/xpBar.ts';
import { hudScale, loadPrefs } from './prefs.ts';
import type { Part, Ui } from './ui.ts';
import { createBagWindow } from './windows/bag.ts';
import { createCharacterWindow } from './windows/character.ts';
import { createLoot } from './windows/loot.ts';
import { createWindows } from './windows/manager.ts';
import { createMenu } from './windows/menu.ts';
import { createSettingsWindow } from './windows/settings.ts';

export const createHud: CreateModule = (g): GameModule => {
  installIcons();
  const root = div('hud', g.uiRoot);
  const layers = { world: div('hud__layer hud__world', root), dock: div('hud__layer hud__dock', root), windows: div('hud__layer hud__windows', root), over: div('hud__layer hud__over', root) };
  div('mount mount--banner', layers.dock).id = 'hud-banner';
  div('mount mount--quests', layers.dock).id = 'hud-quests';
  div('mount mount--map', layers.windows).id = 'hud-map';

  const prefs = loadPrefs();
  const bindings = createBindings(window.localStorage);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const size = { w: 0, h: 0, scale: 1 };
  const off: (() => void)[] = [];

  const resize = () => {
    size.scale = hudScale(window.innerWidth, window.innerHeight, prefs.scale);
    size.w = window.innerWidth / size.scale;
    size.h = window.innerHeight / size.scale;
    root.style.zoom = String(size.scale);
  };
  resize();
  window.addEventListener('resize', resize);
  off.push(() => window.removeEventListener('resize', resize));

  const tips = createTips(layers.over, () => size);
  const ui: Ui = {
    g, prefs, tips, layers,
    windows: createWindows(layers.windows, tips.hide),
    get w() { return size.w; },
    get h() { return size.h; },
    get scale() { return size.scale; },
    get calm() { return motion.matches || g.settings.reduceFlashing; },
    key: (a) => { const k = bindings.keysFor(a)[0]; return k ? keyLabel(k) : ''; },
    on<E extends ClientEvent['e']>(type: E, fn: (ev: ClientEventOf<E>) => void) { off.push(g.bus.on(type, fn)); },
  };

  const interrupt = createInterruptWatch(ui);
  const chat = createChat(ui);
  const death = createDeath(ui);
  const parts: Part[] = [
    interrupt, createScreenEdge(ui), createNameplates(ui, interrupt), createCombatText(ui),
    createPlayerFrame(ui), createTargetFrame(ui, interrupt), createHotbar(ui, interrupt), createXpBar(ui), createCastBar(ui),
    createPrompt(ui), createAnnouncer(ui), chat, createPerf(ui), death,
    createCharacterWindow(ui), createBagWindow(ui), createLoot(ui),
  ];
  createSettingsWindow(ui, { rescale: resize, keysFor: bindings.keysFor });
  createMenu(ui);
  off.push(installKeys(ui, chat, death));

  const online = flagOf(root, 'is-offline'), calm = flagOf(root, 'is-calm'), deadFlag = flagOf(root, 'is-dead');
  return {
    update(dt, now) {
      const { state } = g;
      online(!state.connected);
      calm(ui.calm);
      deadFlag(state.me?.state === 'dead');
      if (!state.me) return;
      const srv = state.serverNow();
      for (let i = 0; i < parts.length; i++) parts[i]!.update(dt, now, srv);
      tips.update(now);
    },
    dispose() { for (const f of off) f(); root.remove(); },
  };
};
