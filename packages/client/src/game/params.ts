import { CLASS_IDS, type ClassId, type SceneId } from '@frontier/shared';

const SCENES: readonly SceneId[] = ['briarvale', 'combat_sandbox', 'player_town', 'frontier_skirmish', 'active_siege', 'ai_stronghold'];

export type Quality = 'auto' | 'low' | 'high';

export interface LaunchParams {
  name: string | null;
  classId: ClassId | null;
  autojoin: boolean;
  /** Which room of the Proving Ground, by its name. */
  room: string | null;
  /** Dev scene requested after joining. Ignored unless the server allows dev commands. */
  scene: SceneId | null;
  /** auto: scale resolution with the frame rate. low: no shadows, half resolution (tests without a GPU). high: always full (screenshots). */
  quality: Quality;
  /** Dev server only: talk to the second, artificially slow game server. */
  lag: boolean;
  /** Send everything to the card before it is seen even where a program paints the picture: for the test of that. */
  prime: boolean;
}

export function readParams(search: string): LaunchParams {
  const q = new URLSearchParams(search);
  const cls = q.get('class');
  const scene = q.get('scene');
  return {
    name: q.get('name'),
    classId: CLASS_IDS.find((c) => c === cls) ?? null,
    room: q.get('room'),
    autojoin: q.get('autojoin') === '1',
    scene: SCENES.find((s) => s === scene) ?? null,
    quality: q.get('q') === 'low' ? 'low' : q.get('q') === 'high' ? 'high' : 'auto',
    lag: q.get('lag') === '1',
    prime: q.get('prime') === '1',
  };
}
