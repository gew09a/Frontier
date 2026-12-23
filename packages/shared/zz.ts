import { valeSpawns, VALE_TALES, taleGifts, xpToNext, AREAS, areaAt } from './src/index.ts';
const far = (x: number, z: number, a: 'goldmeadow' | 'hives' | 'sowhollow') => Math.hypot(x - AREAS[a].x, z - AREAS[a].z);
for (const s of valeSpawns()) if ((s.level ?? 1) >= 3 && (s.x < -90 && s.z > 90)) console.log(s.enemy, s.level, Math.round(s.x), Math.round(s.z), (s as any).area, 'farm', Math.round(far(s.x, s.z, 'goldmeadow')));
let sum = 0; const by: Record<number, number> = {}; for (const t of VALE_TALES) if (!t.classId) { sum += t.rewards.xp; by[t.level] = (by[t.level] ?? 0) + t.rewards.xp; } console.log('all quests', sum, by, VALE_TALES.length);
let w = 0; for (const t of VALE_TALES) w += t.text.split(/\s+/).length; console.log('mean words of an offer', Math.round(w / VALE_TALES.length), 'of a hand-in', Math.round(VALE_TALES.reduce((n, t) => n + t.done.split(/\s+/).length, 0) / VALE_TALES.length));
