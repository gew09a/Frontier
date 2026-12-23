import { GEAR_SLOTS, ITEM_BASES, type InventoryState, type ItemInstance } from '@frontier/shared';
import type { GameContext } from '../contracts.ts';
import type { SoundName } from './bank.ts';
import type { Mixer } from './mixer.ts';

const STEEL: ReadonlySet<string> = new Set(['sword', 'axe', 'dagger', 'greatsword', 'greataxe', 'offblade', 'shield']);
/** What putting it on sounds like: the cloth, the leather or the rings, and the hand closing round a weapon. */
export function wearSound(i: Pick<ItemInstance, 'base'>): SoundName {
  const b = ITEM_BASES[i.base];
  if (!b) return 'wear_cloth';
  if (b.weapon) return STEEL.has(b.weapon) ? 'wear_blade' : b.weapon === 'orb' ? 'wear_jewel' : b.weapon === 'tome' || b.weapon === 'quiver' ? 'wear_leather' : 'wear_wood';
  if (b.armor) return `wear_${b.armor}`;
  return b.slot === 'back' ? 'wear_cloth' : 'wear_jewel';
}

/** Follows what I wear, not what I click: a refused click is silent, and so is logging in. */
export function createGearAudio({ state, bus }: GameContext, mix: Mixer): { dispose(): void } {
  let worn: InventoryState['gear'] | null = null;
  const off = bus.on('local:inventory', () => {
    const now = state.inv?.gear ?? null, was = worn;
    if (now === was) return;
    worn = now;
    if (!now || !was) return;
    const sounds = new Set<SoundName>();
    let taken = false;
    for (const s of GEAR_SLOTS) {
      if (now[s]?.uid === was[s]?.uid) continue;
      if (now[s]) sounds.add(wearSound(now[s])); else taken = true;
    }
    if (sounds.size === 0 && taken) { mix.play('wear_off'); return; }
    // A whole outfit at once is a rustle, not a bazaar.
    let n = 0;
    for (const s of sounds) { if (n >= 3) break; mix.play(s, { delay: 0.09 * n++ }); }
  });
  return { dispose: off };
}
