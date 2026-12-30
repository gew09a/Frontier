import type { PieceKind } from '../../packages/client/src/render/models/format.ts';

/** The list of a delivery (its SPEC.md says what stands in it), read with care: somebody else writes it. Who made a thing and under which terms stays there; nothing of that goes into the game's files. */
export interface Entry {
  /** `slot`: where it is worn; `bag`: it goes with whatever is worn there. */
  id: string; kind: PieceKind | 'animation'; files: string[]; mask?: string; slot?: string; region?: string; hides: string[]; hidesAlso: string[]; fits: string[]; skeleton?: string; hits: Record<string, number>;
  colours: Record<string, { what: string; usual: string }>; neutral?: string; body?: string; hand?: string; /** Of a weapon: what it is. */ weapon?: string; clips: Record<string, { loop?: boolean; speed?: number }>;
  /** Of a creature: its set of moves, and what it holds, bone → weapon. */
  moves?: string; holds: Record<string, string>;
  /** Of what sits on a head: the hair is pressed flat under it instead of gone. Of anything: long hair falls over it. What has to come off for it. */
  flat: boolean; over: boolean; notWith: string[];
  /** Of hair: names of its other shapes. Of a body: how large whatever it holds is beside a man's. */
  shapes: string[]; itemScale?: number;
}
/** What stands in the land. `maps`: its pictures, by what they show (bark, bark_normal, leaves, ...). `ready`: whoever made it calls it finished. */
export interface Prop { id: string; files: string[]; maps: Record<string, string>; mask?: string; colours: Record<string, string>; neutral?: string; ready: boolean; /** Metres: half its trunk at a meter's height, or half of what one bumps into; and where the boughs begin. */ girth?: number; boughs?: number }
const KINDS = new Set(['body', 'head', 'hair', 'eyes', 'armor', 'weapon', 'enemy', 'animation']);
const record = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const texts = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const text = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' ? v : undefined);
/** Within the delivery and nowhere else. */
const PATH = /^(?!.*(?:^|\/)\.\.?(?:\/|$))[\w][\w./-]*$/, HEX = /^#[0-9a-f]{6}$/i, NAME = /^[a-z][a-z0-9_]*$/;

/** What can be used, and why the rest cannot. Only what is `ready` counts (of what stands in the land also what is still being made: the game shows it on request only), and only what says where it comes from and what use of it is allowed. */
export function readManifest(json: unknown): { ready: Entry[]; props: Prop[]; waiting: number; refused: string[] } {
  const ready: Entry[] = [], props: Prop[] = [], refused: string[] = [], seen = new Set<string>(); let waiting = 0;
  if (!Array.isArray(json)) return { ready, props, waiting, refused: ['manifest.json is not a list'] };
  json.forEach((raw: unknown, i) => {
    const e = record(raw), id = text(e.id) ?? '', no = (why: string): void => { refused.push(`${id || `entry ${i + 1}`}: ${why}`); };
    if (e.status !== 'ready' && !(e.type === 'prop' && e.status === 'wip')) { waiting++; return; }
    if (!NAME.test(id)) return no('its id has to be lowercase letters, digits and underscores');
    if (seen.has(id)) return no('there are two of that id');
    if (!text(e.origin) || !text(e.license)) return no('origin or license is missing');
    if (e.type === 'prop') {
      const files = texts(e.files), maps: Prop['maps'] = {}, c = record(record(e.info).colors), colours: Prop['colours'] = {}, mask = text(e.mask), neutral = text(c.neutral), info = record(e.info), first = (v: unknown, i: number): number | undefined => { const x = Array.isArray(v) ? (v[i] as unknown) : i === 0 ? v : undefined; return typeof x === 'number' && x > 0 ? x : undefined; }, girth = first(info.trunk, 0) ?? first(info.round, 0), boughs = first(info.crown, 1);
      if (files.length === 0 || !files.every((f) => PATH.test(f) && f.endsWith('.glb'))) return no('files have to be .glb inside the delivery');
      for (const [k, v] of Object.entries(record(e.maps))) { if (typeof v !== 'string' || !PATH.test(v) || !v.endsWith('.png')) return no(`${k} has to be a .png inside the delivery`); maps[k] = v; }
      if (mask !== undefined && !(PATH.test(mask) && mask.endsWith('.png'))) return no('mask has to be a .png inside the delivery');
      for (const k of ['R', 'G', 'B', 'A']) { const usual = text(record(c[k]).default); if (usual && HEX.test(usual)) colours[k] = usual.toLowerCase(); }
      seen.add(id); props.push({ id, files, maps, colours, ready: e.status === 'ready', ...(mask ? { mask } : {}), ...(neutral && HEX.test(neutral) ? { neutral: neutral.toLowerCase() } : {}), ...(girth ? { girth } : {}), ...(boughs ? { boughs } : {}) }); return;
    }
    if (typeof e.type !== 'string' || !KINDS.has(e.type)) return no(`unknown type ${String(e.type)}`);
    const files = texts(e.files), info = record(e.info), c = record(info.colors), mask = text(e.mask);
    if (files.length === 0 || !files.every((f) => PATH.test(f) && f.endsWith('.glb'))) return no('files have to be .glb inside the delivery');
    if (mask !== undefined && !(PATH.test(mask) && mask.endsWith('.png'))) return no('mask has to be a .png inside the delivery');
    if (e.type === 'armor' && !text(e.slot)) return no('armor without a slot');
    if (e.type === 'body' && !text(e.region)) return no('a body without a region');
    seen.add(id);
    const colours: Entry['colours'] = {}, hits: Entry['hits'] = {}, clips: Entry['clips'] = {}, holds: Entry['holds'] = {}, moves = text(info.moves);
    for (const k of ['R', 'G', 'B', 'A']) { const x = record(c[k]), usual = text(x.default); if (usual && HEX.test(usual)) colours[k] = { what: text(x.what) ?? '', usual: usual.toLowerCase() }; }
    for (const [k, v] of Object.entries(record(e.hits))) if (typeof v === 'number' && v >= 0) hits[k] = v;
    for (const [k, v] of Object.entries(record(info.weapons))) if (typeof v === 'string' && NAME.test(v)) holds[k] = v;
    for (const [k, v] of Object.entries(record(info.clips))) { const x = record(v); clips[k] = { ...(typeof x.loop === 'boolean' ? { loop: x.loop } : {}), ...(typeof x.speed === 'number' && x.speed > 0 ? { speed: x.speed } : {}) }; }
    const neutral = text(c.neutral), skeleton = text(e.skeleton), slot = text(info.extra) ?? text(e.slot), region = text(e.region) ?? (e.type === 'head' ? text(info.part) : undefined), body = text(info.body), hand = text(info.hand), weapon = text(info.weapon), scale = info.item_scale;
    ready.push({ id, kind: e.type as Entry['kind'], files, hides: texts(e.hides), hidesAlso: [...texts(info.hides_also), ...texts(e.hides_also)], fits: texts(e.fits), hits, colours, clips, holds, flat: info.hair_under_hat === true, over: info.kind === 'cape' || info.hair_over === true, notWith: texts(info.not_with), shapes: Object.keys(record(info.shape_keys)), ...(typeof scale === 'number' && scale > 0.2 && scale < 5 ? { itemScale: scale } : {}), ...(moves ? { moves } : {}),
      ...(mask ? { mask } : {}), ...(slot ? { slot } : {}), ...(region ? { region } : {}), ...(skeleton ? { skeleton } : {}), ...(neutral && HEX.test(neutral) ? { neutral: neutral.toLowerCase() } : {}), ...(body ? { body } : {}), ...(hand ? { hand } : {}), ...(weapon ? { weapon } : {}) });
  });
  return { ready, props, waiting, refused };
}
