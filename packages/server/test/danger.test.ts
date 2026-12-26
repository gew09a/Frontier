import { describe, expect, it } from 'vitest';
import { DUNGEONS, ENEMIES, ENEMY_ABILITIES, mistakeScale, type ClassId, type DungeonId } from '@frontier/shared';
import { FLAWLESS, PERSON, runDungeonBots, type Player } from '../../../tests/bots/dungeon.ts';

/** docs/danger.md, on a small scale: half of those who play like people fall to a boss, and hardly any of those who make no mistakes. The big tables are made with a hundred of each. */
const CLASSES: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
/** The room one comes from. */
const FROM: Readonly<Record<string, string>> = { gudgeon: 'cloister', scrivener: 'day_stair', precentor: 'crossing', cellarer: 'cellar_stair', abbot: 'tombs' };

const attempts = (who: Player, seeds: readonly number[]): number => {
  let fell = 0;
  for (const c of CLASSES) for (const boss of Object.keys(FROM)) for (const seed of seeds) {
    const r = runDungeonBots('drowned_abbey', { classes: [c], level: 14, rarity: 'uncommon' }, who, { seed, only: [...(boss === 'abbot' ? ['use:wheel_bell'] : []), `boss:${boss}`], from: FROM[boss]!, quiet: true, once: true, maxMinutes: 12 });
    if (!r.finished || r.legs.at(-1)!.tries > 1) fell++;
  }
  return fell / (CLASSES.length * Object.keys(FROM).length * seeds.length);
};

describe('the danger of a dungeon', () => {
  it('is in what one can see coming, and no single mistake is the end', () => {
    for (const id of Object.keys(DUNGEONS) as DungeonId[]) {
      const def = DUNGEONS[id], who = new Set([...def.packs.flatMap((p) => p.members.map((m) => m.enemy)), ...def.bosses.map((b) => b.enemy)]);
      for (const e of who) for (const abil of ENEMIES[e].abilities) {
        const a = ENEMY_ABILITIES[abil]!, warned = !!a.telegraph || a.interruptible;
        for (const f of a.effects) if (f.t === 'damage') {
          if (warned) expect(f.life, `${abil} is warned of and says what a mistake costs`).toBeGreaterThan(0.2); else expect(f.life, `${abil} comes without a warning`).toBeUndefined();
          if (f.life) expect(f.life * 1.06 * mistakeScale(5), abil).toBeLessThan(0.9);
        }
      }
      for (const h of [...def.hazards, ...def.traps]) expect(h.hurt * 1.06 * mistakeScale(5), h.id).toBeLessThan(0.9);
    }
  });
  it('beats a person about every other time, and nobody who makes no mistakes', () => {
    const person = attempts(PERSON, [1, 2, 3, 4]), flawless = attempts(FLAWLESS, [1, 2]);
    expect(person).toBeGreaterThan(0.33); expect(person).toBeLessThan(0.72);
    expect(flawless).toBeLessThan(0.1);
  }, 600_000);
});
