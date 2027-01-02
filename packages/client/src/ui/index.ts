/**
 * The HUD: DOM over the canvas. Reads ClientState and the event bus, acts only through Intents.
 *
 * Layers, bottom to top:
 *   world    nameplates, floating numbers, screen edges (positions come from the 3D scene)
 *   dock     everything pinned to the screen: unit frames, hotbar, cast bar, chat, notices
 *   windows  character, bag, loot, settings, conversations, counters, maps
 *   over     death overlay, tooltips
 *
 * Top centre, from the top: compass, then the sign of the place or the siege (#hud-siege), then the
 * boss. parts/topStack.ts adds up their heights, and titles and news start below.
 */
import { AT_HOME, moved } from '@frontier/shared';
import type { ClientEvent, ClientEventOf, CreateModule, GameModule } from '../contracts.ts';
import { keepsTopRow, printedKey, storedBindings } from '../input/bindings.ts';
import { rules } from '../render/graphics.ts';
import './css/base.css';
import './css/frames.css';
import './css/hotbar.css';
import './css/talents.css';
import './css/world.css';
import './css/notices.css';
import './css/windows.css';
import './css/frontier.css';
import './css/map.css';
import './css/siege.css';
import './css/vale.css';
import './css/power.css';
import './css/valeMap.css';
import './css/party.css';
import './css/partyMarks.css';
import './css/aldermark.css';
import './css/landMap.css';
import './css/cities.css';
import './css/log.css';
import './css/war.css';
import './css/frontline.css';
import './css/finds.css';
import './css/crafts.css';
import './css/barter.css';
import './css/friends.css';
import './css/feedback.css';
import './css/devTools.css';
import './css/glass.css';
import './css/atlas.css';
import { createCalendar } from './calendar.ts';
import { div, flagOf } from './dom.ts';
import { installIcons } from './icons/index.ts';
import { installKeys } from './keys.ts';
import { keyLabel } from './logic/format.ts';
import { createLandMap } from './map/land/window.ts';
import { createAtlas } from './atlas/window.ts';
import { createMapWindow } from './map/window.ts';
import { createHallMap } from './map/hallWindow.ts';
import { createValeMap } from './map/valeWindow.ts';
import { createAnnouncer } from './parts/announce.ts';
import { createFeats } from './parts/feat.ts';
import { createEventSign } from './parts/eventSign.ts';
import { createAreaSign } from './parts/areaSign.ts';
import { createBoons } from './parts/boons.ts';
import { createBossFrame } from './parts/bossFrame.ts';
import { createBreathBar } from './parts/breath.ts';
import { createUnseen } from './parts/unseen.ts';
import { createCastBar } from './parts/castBar.ts';
import { createChat } from './parts/chat.ts';
import { createCombatText } from './parts/combatText.ts';
import { createProving } from './proving/index.ts';
import { createCompass } from './parts/compass.ts';
import { createDeath } from './parts/death.ts';
import { createDrag as createBarDrag } from './parts/drag.ts';
import { createEating } from './parts/eating.ts';
import { createGuide } from './parts/guide.ts';
import { createHalls } from './parts/halls.ts';
import { createPartyFrames } from './parts/partyFrames.ts';
import { createPartyMenu } from './parts/partyMenu.ts';
import { createPlateSight, createSight } from './logic/sight.ts';
import { createPageWindow } from './windows/page.ts';
import { createHotbar } from './parts/hotbar.ts';
import { createInterruptWatch } from './parts/interrupt.ts';
import { createMinimap } from './parts/minimap.ts';
import { createMoments } from './parts/moments.ts';
import { createVeins } from './parts/veins.ts';
import { createNameplates } from './parts/nameplates.ts';
import { createPerf } from './parts/perf.ts';
import { createPlayerFrame } from './parts/playerFrame.ts';
import { createPrompt } from './parts/prompt.ts';
import { createRumors } from './parts/rumor.ts';
import { createScreenEdge } from './parts/screenEdge.ts';
import { createSiege } from './parts/siege.ts';
import { createSign } from './parts/sign.ts';
import { createTargetFrame } from './parts/targetFrame.ts';
import { createFirstNews } from './frontline/firsts.ts';
import { createToaster } from './parts/toaster.ts';
import { createTopStack } from './parts/topStack.ts';
import { createTips } from './parts/tooltip.ts';
import { createTownSign } from './parts/townSign.ts';
import { createWarSign } from './windows/warSign.ts';
import { createAwayWindow } from './frontline/away.ts';
import { createDepotWindow } from './frontline/depot.ts';
import { createBehind } from './frontline/behind.ts';
import { createHornHint } from './frontline/horn.ts';
import { createFrontSign } from './frontline/sign.ts';
import { createTownWork } from './parts/townWork.ts';
import { createVoice } from './parts/voice.ts';
import { createPinned } from './parts/pinned.ts';
import { createTracker } from './parts/tracker.ts';
import { createBenchSigns } from './frontline/benches.ts';
import { createXpBar } from './parts/xpBar.ts';
import { hudScale, leastPx, loadPrefs } from './prefs.ts';
import { createTracking } from './tracking.ts';
import type { Part, Ui } from './ui.ts';
import { createCraftWindow } from './windows/craft.ts';
import { createBagWindow } from './windows/bag.ts';
import { createBankWindow } from './windows/bank.ts';
import { createBarterWindow } from './windows/barter.ts';
import { createCharacterWindow } from './windows/character.ts';
import { createDrag } from './windows/drag.ts';
import { createLogWindow } from './windows/log.ts';
import { createLoot } from './windows/loot.ts';
import { createWindows } from './windows/manager.ts';
import { createMenu } from './windows/menu.ts';
import { createOffersWindow } from './windows/offers.ts';
import { createSettingsWindow } from './windows/settings.ts';
import { createShopWindow } from './windows/shop.ts';
import { createSpellbook } from './windows/spellbook.ts';
import { createTalentWindow } from './windows/talents.ts';
import { createTalkWindow } from './windows/talk.ts';
import { createFriendsWindow } from './windows/friends.ts';
import { createFeedbackWindow } from './windows/feedback.ts';
import { createDevTools } from './windows/devTools.ts';
import { createFolkWindow } from './windows/town/folk.ts';
import { createTownWindow } from './windows/town/window.ts';
import { createTrainerWindow } from './windows/trainer.ts';
import { createFindsWindow } from './windows/finds/book.ts';
import { createMeetWindow } from './windows/finds/meet.ts';
import { createWaysWindow } from './windows/ways.ts';

const NARROW_W = 1390;
/** Under this height, a laptop's with the browser's own bars on it, what is only nice to have is smaller. */
const LOW_H = 760;
/** On a very weak machine whatever says where one is and what comes next is looked at a few times a second, one after the other. Never what a fight is read by. */
let turn = 0;
function calmly(p: Part): Part {
  const every = rules().hudMs; if (!every) return p;
  let debt = 0, next = performance.now() + (turn++ % 6) * (every / 6);
  return { update(dt, now, srv) { debt += dt; if (now < next) return; next = now + every; p.update(debt, now, srv); debt = 0; } };
}

export const createHud: CreateModule = (g): GameModule => {
  installIcons();
  const root = div(AT_HOME ? 'hud' : 'hud is-front', g.uiRoot);
  const layers = { world: div('hud__layer hud__world', root), dock: div('hud__layer hud__dock', root), windows: div('hud__layer hud__windows', root), over: div('hud__layer hud__over', root) };
  const mount = (id: string, layer: HTMLElement) => { const el = div(`mount mount--${id}`, layer); el.id = `hud-${id}`; return el; };
  const banner = mount('banner', layers.dock), corner = mount('corner', layers.dock), questList = mount('quests', corner), mapSheet = mount('map', layers.windows);
  // Titles, level-ups, news and notices share one column, so they push each other down instead of overlapping.
  const column = div('top', layers.dock);

  const prefs = loadPrefs();
  const bindings = storedBindings(), topRowKept = keepsTopRow(navigator);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const size = { w: 0, h: 0, scale: 1 };
  const off: (() => void)[] = [];

  const resize = () => {
    size.scale = hudScale(window.innerWidth, window.innerHeight, prefs.scale);
    size.w = window.innerWidth / size.scale;
    size.h = window.innerHeight / size.scale;
    root.style.zoom = String(size.scale); root.style.setProperty('--least', `${leastPx(size.scale)}px`);
    // Here the frame of my target reaches the corner: the buttons there move up.
    root.classList.toggle('is-narrow', size.w < NARROW_W);
    root.classList.toggle('is-low', size.h < LOW_H);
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
    key: (a, long) => { const k = printedKey(bindings.keysFor(a), topRowKept); return k ? keyLabel(k, long) : ''; },
    onKeys(write) { write(); off.push(bindings.onChange(write)); },
    on<E extends ClientEvent['e']>(type: E, fn: (ev: ClientEventOf<E>) => void) { off.push(g.bus.on(type, fn)); },
  };

  const interrupt = createInterruptWatch(ui);
  const chat = createChat(ui);
  const death = createDeath(ui);
  const toaster = createToaster(ui), tracking = createTracking(ui), announcer = createAnnouncer(ui, column);
  const offers = createOffersWindow(ui, tracking), talk = createTalkWindow(ui, tracking), drag = createDrag(ui), shop = createShopWindow(ui, drag), craft = createCraftWindow(ui, shop), trainer = createTrainerWindow(ui), ways = createWaysWindow(ui, tracking), meet = createMeetWindow(ui), folk = createFolkWindow(ui), town = createTownWindow(ui);
  /** M, and the button. Every country has its map; in the Proving Field there is nothing to draw. */
  const openMap = (): void => {
    if (g.state.world) ui.windows.toggle('map');
    else if (g.state.zone === 'briarvale') ui.windows.toggle('vale');
    else if (g.state.dungeon) ui.windows.toggle('halls');
    else if (g.state.zone === 'continent') ui.windows.toggle('land');
    else g.bus.emit({ e: 'local:notice', text: 'Nobody has drawn a map of the Proving Field. You can see all of it from here', kind: 'error' });
  };
  const calendar = createCalendar(ui), stack = createTopStack(root);
  const compass = createCompass(ui, banner, tracking);
  const signAt = div('', banner), siegeAt = div('', banner);
  siegeAt.id = 'hud-siege';
  const boss = createBossFrame(ui, banner, stack, interrupt);
  const moments = createMoments(ui, column, toaster, announcer, tracking, calendar, () => boss.shown);
  const siege = createSiege(ui, siegeAt, stack, () => boss.shown, () => moments.ending, () => ui.windows.toggle('map', true));
  const sign = createSign(ui, signAt, stack, announcer, () => siege.here || boss.shown || moments.ending);
  const player = createPlayerFrame(ui), bank = createBankWindow(ui, drag), barter = createBarterWindow(ui, drag);
  // The hand for what goes on the bar; pieces of gear have their own (windows/drag.ts). Dropped beside the bar, what came from it is taken off.
  const toBar = createBarDrag(layers.over, () => size.scale, (held, to) => { if (to !== null || held.from !== null) g.intents.setBar(moved(g.state.bar, held.entry, held.from ?? (g.state.bar.includes(held.entry) ? g.state.bar.indexOf(held.entry) : null), to)); }, tips.hide);
  const eating = createEating(ui), bar = div('hb', layers.dock), hotbar = createHotbar(ui, bar, interrupt, toBar, eating);
  const sight = createSight(g.state), feedback = createFeedbackWindow(ui, tracking);
  off.push(feedback.dispose);
  const townSign = createTownSign(ui, signAt, stack, announcer), warSign = AT_HOME ? createWarSign(ui, signAt, stack, announcer) : createFrontSign(ui, signAt, stack, announcer), eventSign = createEventSign(ui, signAt, stack, () => boss.shown);
  const parts: Part[] = [
    tracking, interrupt, createScreenEdge(ui), createVeins(ui), ...(AT_HOME ? [] : [calmly(createBenchSigns(ui))]), createNameplates(ui, interrupt, tracking, () => boss.id, createPlateSight(g.state, sight)), createCombatText(ui),
    player, calmly(createBoons(ui, player.el, calendar)), createTargetFrame(ui, interrupt, () => boss.id), hotbar, calmly(createXpBar(ui)), createCastBar(ui), createBreathBar(ui),
    createPrompt(ui), ...(AT_HOME ? [] : [createHornHint(ui), createDepotWindow(ui), createAwayWindow(ui), createFirstNews(ui, toaster), createBehind(ui, layers.dock), createUnseen(ui)]), createVoice(ui), announcer, createFeats(ui, column, AT_HOME ? null : announcer), compass, boss, siege, calmly(sign), calmly(townSign), calmly(warSign), calmly(eventSign), calmly(createAreaSign(ui, signAt, stack, announcer, () => townSign.shown || warSign.shown || eventSign.shown)), calmly(createMinimap(ui, corner, tracking, openMap, sight)), calmly(createHalls(ui, corner)), calmly(createTracker(ui, questList, tracking)), calmly(createTownWork(ui, questList, town.open)), calmly(createPinned(ui, corner)), moments, chat, createGuide(ui), createPartyFrames(ui), createPartyMenu(ui, (name) => chat.begin(`/w ${name} `)), createPageWindow(ui), createRumors(ui), createPerf(ui), death,
    createCharacterWindow(ui, drag), /* These open the bag, and it must not stand there empty for a frame. */ bank, shop, barter, createBagWindow(ui, bank, shop, barter, eating, drag, toBar, craft.stores), createLoot(ui, toaster), toaster, offers, talk, craft, trainer, ways, folk, town, meet, createFindsWindow(ui), createMapWindow(ui, mapSheet, tracking, calendar), createValeMap(ui, mapSheet, tracking), (AT_HOME ? createLandMap : createAtlas)(ui, mapSheet, tracking), createHallMap(ui, mapSheet), createLogWindow(ui, tracking, openMap), createSpellbook(ui, toBar), createTalentWindow(ui), createFriendsWindow(ui, chat), ...(AT_HOME ? [] : createProving(ui, interrupt)), feedback, createMenu(ui, openMap, town.open, craft.toggle),
  ];
  createDevTools(ui);
  createSettingsWindow(ui, { rescale: resize, bindings });
  off.push(installKeys(ui, bindings, { chat, death, dialogs: { offers, talk, shop, trainer, ways, folk, meet, craft }, map: openMap, town: town.open, craft: craft.toggle, barter }));

  const online = flagOf(root, 'is-offline'), calm = flagOf(root, 'is-calm'), deadFlag = flagOf(root, 'is-dead'), proving = flagOf(root, 'is-proving');
  return {
    update(dt, now) {
      const { state } = g;
      online(!state.connected);
      calm(ui.calm);
      deadFlag(state.me?.state === 'dead'); proving(state.proving !== null);
      if (!state.me) return;
      const srv = state.serverNow();
      for (let i = 0; i < parts.length; i++) parts[i]!.update(dt, now, srv);
      tips.update(now);
    },
    dispose() { for (const f of off) f(); root.remove(); },
  };
};
