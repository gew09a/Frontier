import type { RegionId } from '../continent/api.ts';

/** What belongs to a region is called `<region>:<name>`, so that sixteen authors can each have a wolf. */
export type RealmId = `${RegionId}:${string}`;
export type TaleId = `tale:${string}`;

/** In its own files a region leaves its name off. Whatever has a colon in it is meant exactly as it is written. */
export const realmId = (region: RegionId, name: string): RealmId => (name.includes(':') ? name : `${region}:${name}`) as RealmId;
export const realmTaleId = (region: RegionId, name: string): TaleId => (name.startsWith('tale:') ? name : `tale:${region}:${name}`) as TaleId;
/** `hollowdown:wolf` → `hollowdown`. Null for what is older than the regions. */
export const regionOf = (id: string): RegionId | null => { const bare = id.startsWith('tale:') ? id.slice(5) : id, i = bare.indexOf(':'); return i < 0 ? null : bare.slice(0, i) as RegionId; };
