import { ABILITIES, abilitiesForClass, insideShape, type ClassId, type GameEvent } from '@frontier/shared';
import type { Bot } from '../bots/client.ts';

type Tele = Extract<GameEvent, { e: 'tele' }>;

/**
 * A competent stranger for group tests: stays at range of one enemy, presses what is ready, steps
 * out of telegraphs after a human pause, and (mage) heals whoever is low.
 */
export function partner(bot: Bot, classId: ClassId, enemyId: () => number | null): () => void {
  const kit = abilitiesForClass(classId).filter((a) => a.id !== 'disengage');
  const readyAt = new Map<string, number>();
  let busyUntil = 0;

  const think = () => {
    const me = bot.me, id = enemyId();
    const foe = id === null ? undefined : bot.entities.get(id);
    if (!foe || foe.st === 'dead' || me.st === 'dead') { bot.stop(); if (me.st === 'dead') bot.send({ t: 'respawn' }); return; }
    const now = bot.serverNow();
    const x = bot.predicted.x, z = bot.predicted.z;
    bot.input.yaw = Math.atan2(foe.x - x, foe.z - z);

    const gone = new Set(bot.events.filter((e) => e.e === 'teleStop').map((e) => e.id));
    const danger = bot.events.filter((e): e is Tele => e.e === 'tele' && !gone.has(e.id) && e.end > now - 60 && now > e.start + 300);
    const hurts = (px: number, pz: number) => danger.some((t) => insideShape(t.shape, t.x, t.z, t.yaw, px, pz, 0.8));
    if (hurts(x, z)) {
      for (let d = 0.8; d < 10; d += 0.8) for (let i = 0; i < 12; i++) {
        const tx = x + Math.sin((i / 12) * Math.PI * 2) * d, tz = z + Math.cos((i / 12) * Math.PI * 2) * d;
        if (!hurts(tx, tz)) { bot.moveToward(tx, tz); return; }
      }
    }
    const gap = Math.hypot(foe.x - x, foe.z - z);
    if (gap > 20) { bot.moveToward(foe.x, foe.z); return; }
    bot.stop();
    if (now < busyUntil) return;
    const hurt = [...bot.entities.values()].filter((e) => e.k === 'player' && e.st !== 'dead' && e.hp < e.mhp * 0.6).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0];
    for (const a of kit) {
      const heals = a.effects.some((e) => e.t === 'heal') || a.id === 'renewing_light';
      if (heals !== !!hurt || a.area.k === 'aroundSelf') continue;
      if ((readyAt.get(a.id) ?? 0) > now || bot.self.res < a.cost || me.lvl < a.levelReq) continue;
      bot.send({ t: 'target', id: foe.id });
      bot.cast(a.id, heals ? hurt!.id : foe.id);
      readyAt.set(a.id, now + Math.max(ABILITIES[a.id]!.cooldownMs, 1000) + a.castMs);
      busyUntil = now + Math.max(1000, a.castMs) + 40;
      return;
    }
  };
  const timer = setInterval(think, 50);
  return () => { clearInterval(timer); bot.stop(); };
}
