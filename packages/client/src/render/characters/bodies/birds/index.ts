import type { CharacterDefinition } from '../../body.ts';
import { batSwarm, harpy, mothGiant } from './flutter.ts';
import { marchwing } from './marchwing.ts';
import { carrionBird, roc } from './raptors.ts';

export const BIRDS: Readonly<Record<string, CharacterDefinition>> = { roc, carrion_bird: carrionBird, marchwing, harpy, bat_swarm: batSwarm, moth_giant: mothGiant };
