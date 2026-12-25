import { ABILITIES, CLASSES, ENEMY_ABILITIES, isSteady, type AbilityDef, type ClassId, type EnemyAbilityDef } from '@frontier/shared';
import type { CharacterAction, ClientEventOf, ClientSettings, EventBus } from '../../contracts.ts';
import { angleDelta } from '../../input/steering.ts';
import type { GameEntity, GameState } from '../State.ts';
import { flashLook, type FlashLook } from './flash.ts';
import type { ImpactClock } from './ImpactClock.ts';

/**
 * Turns combat events into bodies that act: who swings, when it connects, who reels, who freezes.
 * Everything here is cosmetic. It runs on event emission, and the EventDirector has already made
 * sure that is the right frame.
 */
export interface CombatActionsDeps {
  state: GameState;
  bus: EventBus;
  clock: ImpactClock;
  hitStop(ids: readonly number[], ms: number): void;
  settings: Pick<ClientSettings, 'reduceFlashing'>;
}

export interface CombatActions {
  /** Before characters are posed: keep strikes on schedule and let casts release on time. */
  update(serverNow: number): void;
  /** An impact of mine moved. */
  retime(abil: string, at: number): void;
}

const abilityOf = (id: string | null): AbilityDef | undefined => (id === null ? undefined : ABILITIES[id] ?? ENEMY_ABILITIES[id]);

/** Released projectiles leave the hand this soon after the key press: long enough to read as a throw. */
const SNAP_RELEASE_MS = 60;
/** A finished cast already holds the weapon high; the drop itself takes this long. */
const RELEASE_LEAD_MS = 85;
/** A hurled rock has to land when the cast ends, so it leaves the hand this much earlier. Agreed with render/vfx. */
const HURL_FLIGHT_MS = 460;

/** Freeze and shove per weight class. Autos only stop time when they crit. */
const WEIGHT = {
  auto: { stop: 0, crit: 45, knock: 0.05, flinch: 0.55, flash: 0.4 },
  small: { stop: 0, crit: 45, knock: 0.06, flinch: 0.7, flash: 0.55 },
  medium: { stop: 50, crit: 65, knock: 0.13, flinch: 1, flash: 0.8 },
  large: { stop: 72, crit: 90, knock: 0.22, flinch: 1.35, flash: 1 },
} as const;
/** Running through a frozen animation looks like lag, so a moving player does not stop. */
const STILL_SPEED = 1.5;
const MELEE_GAP = 6;

function releaseAction(def: AbilityDef): CharacterAction {
  const { cast } = def.fx;
  // Work with the hands is no blow at anybody, and never comes this way.
  return cast === 'channel' || cast === 'mine' || cast === 'hew' || cast === 'reap' || cast === 'flay' || cast === 'forge' || cast === 'stitch' ? 'throw' : cast;
}

function meleeAuto(e: GameEntity): boolean {
  return e.kind !== 'player' || (CLASSES[e.def as ClassId]?.auto.projectileSpeed ?? 0) === 0;
}
function autoAction(e: GameEntity): CharacterAction {
  return meleeAuto(e) ? 'attack' : e.def === 'ranger' ? 'shoot' : 'throw';
}

const isHurled = (def: AbilityDef): boolean => (def as EnemyAbilityDef).telegraph?.at === 'target' && def.fx.cast === 'throw';
/** The body's contact is the damage itself; everything else lets go of something that flies. */
const landsByHand = (def: AbilityDef): boolean => def.projectileSpeed === 0 && def.castMs === 0 && def.area.k !== 'aroundTarget';

export function createCombatActions(d: CombatActionsDeps): CombatActions {
  const { state, bus, clock } = d;
  const look: FlashLook = { strength: 0, rim: 0 };
  const get = (id: number | null | undefined): GameEntity | undefined => (id === null || id === undefined ? undefined : state.entities.get(id));

  const strike = (e: GameEntity, action: CharacterAction, at: number, abil: string | null, raised: boolean) => {
    e.strikeAt = at;
    e.strikeAbil = abil;
    e.view?.strike(action, (at - state.serverNow()) / 1000, raised);
  };

  const onFire = (ev: ClientEventOf<'fire'>) => {
    const e = get(ev.src);
    if (!e?.view || e.state === 'dead') return;
    if (ev.abil === null) {
      // An auto-attack must not cut an ability short; its number still shows.
      if (e.strikeAbil !== null && e.view.winding) return;
      strike(e, autoAction(e), meleeAuto(e) ? ev.hitAt : ev.at + SNAP_RELEASE_MS, null, false);
      return;
    }
    const def = abilityOf(ev.abil);
    if (!def) return;
    // The cast bar already told us when this would go off and the body acted on that.
    if (e.releasedCast === ev.abil) { e.releasedCast = null; return; }
    // With a cast bar the body has been told already (see above). Without one, a boon has made it instant: throw it like any instant.
    const blink = def.effects.find((f) => f.t === 'dash' && f.dir === 'heading');
    if (blink?.t === 'dash') { e.view.vanish(blink.seconds); e.view.flash(1); }
    strike(e, releaseAction(def), landsByHand(def) ? ev.hitAt : ev.at + SNAP_RELEASE_MS, ev.abil, false);
  };

  const onDamage = (ev: ClientEventOf<'dmg'>) => {
    const victim = get(ev.dst);
    if (!victim || ev.immune || ev.amt <= 0) return;
    // Damage over time shows in the number; a body that blinks every second says nothing new.
    if (ev.kind === 'dot') return;
    const def = abilityOf(ev.abil);
    // Ground that burns once a second, or the fourth of five quick blows, has no weight of its own.
    const w = WEIGHT[ev.kind === 'auto' || !def || isSteady(ev.abil) ? 'auto' : def.repeat ? 'small' : def.fx.tier];
    const now = performance.now();
    flashLook(ev.crit ? Math.min(1, w.flash * 1.25) : w.flash, victim.rank, victim.isSelf, now - victim.flashedAt, d.settings.reduceFlashing, look);
    if (look.strength > 0) { victim.view?.flash(look.strength, look.rim); victim.flashedAt = now; }
    const attacker = get(ev.src);
    if (!attacker || attacker === victim) return;

    const dx = victim.x - attacker.x, dz = victim.z - attacker.z;
    const gap = Math.hypot(dx, dz) || 1;
    victim.view?.hit(w.flinch * (ev.crit ? 1.25 : 1), angleDelta(victim.yaw, Math.atan2(dx, dz)));
    // Heavy bodies barely move; that is how you can tell they are heavy.
    const push = (w.knock * (ev.crit ? 1.4 : 1)) / Math.max(1, victim.scale ** 1.6);
    victim.knockX += (dx / gap) * push;
    victim.knockZ += (dz / gap) * push;

    const ms = ev.crit ? w.crit : w.stop;
    if (ms === 0 || !(attacker.isSelf || victim.isSelf)) return;
    const stops = (e: GameEntity) => !(e.isSelf && e.speed > STILL_SPEED);
    const melee = (def?.projectileSpeed ?? 0) === 0 && gap < MELEE_GAP + victim.radius;
    d.hitStop([stops(victim) ? victim.id : -1, melee && stops(attacker) ? attacker.id : -1], ms);
  };

  bus.on('fire', onFire);
  bus.on('dmg', onDamage);
  bus.on('dash', (ev) => {
    const e = get(ev.id);
    if (!e || e.isSelf) return;
    if (ev.leap && e.cast?.abil === ev.leap.abil && e.releasedCast !== ev.leap.abil) {
      // The blow is the landing: the body is in the air until the warning ends.
      e.releasedCast = ev.leap.abil;
      strike(e, 'dash', clock.arrival(e.cast.end), ev.leap.abil, true);
    } else if (!ev.leap && !e.view?.winding) e.view?.play('dash');
  });
  bus.on('loot', () => state.me?.view?.play('loot'));
  bus.on('castStop', (ev) => {
    const e = get(ev.src);
    if (!e || e.isSelf) return;
    e.releasedCast = null;
    e.view?.cancelAction();
    // Being interrupted must look like it hurt.
    if (ev.reason === 'interrupted') e.view?.hit(1.3, Math.PI);
  });
  bus.on('local:castEnd', (ev) => {
    const me = state.me;
    if (!me || ev.completed) return;
    me.releasedCast = null;
    if (me.strikeAbil === ev.abil && me.view?.winding) me.view.cancelAction();
  });
  bus.on('local:rollback', (ev) => {
    const me = state.me;
    // Only if the blow has not landed yet; undoing a finished swing would look stranger than leaving it.
    if (me?.strikeAbil === ev.abil && me.view?.winding) me.view.cancelAction();
  });

  return {
    retime(abil, at) {
      const me = state.me, def = ABILITIES[abil];
      if (me && def && me.strikeAbil === abil && landsByHand(def)) me.strikeAt = at;
    },
    update(now) {
      for (const e of state.entities.values()) {
        const v = e.view;
        if (!v) continue;
        // Re-aim every frame: hit-stop and slow frames eat animation time, the appointment stands.
        if (v.winding) v.retime((e.strikeAt - now) / 1000);
        const c = e.isSelf ? state.cast : e.cast;
        if (!c || e.releasedCast === c.abil) continue;
        const def = abilityOf(c.abil);
        if (!def) continue;
        // Start the drop early enough that it connects exactly when the spell goes off.
        const at = e.isSelf ? c.end : isHurled(def) ? c.end - HURL_FLIGHT_MS : clock.arrival(c.end);
        if (now < at - RELEASE_LEAD_MS) continue;
        e.releasedCast = c.abil;
        strike(e, releaseAction(def), at, c.abil, true);
      }
    },
  };
}
