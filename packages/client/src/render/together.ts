import * as THREE from 'three';

/**
 * Equal things of a batch in one call. What looks like one call for a whole batch (WEBGL_multi_draw) is taken apart again by the browser: Chrome
 * makes one call of the driver out of every single thing in it, on Windows, on a Chromebook and everywhere else, and tells the shader before each
 * whose turn it is. A town has five thousand things in its picture and in its shadow. Of things with the same shape the card can draw any number
 * in one call: so the list of a batch names every shape once, and how many of it there are. On a laptop with Intel Iris Xe that was worth 3 of 35 ms
 * in Wethercross on Low, and 4 of 68 with everything on.
 *
 * The shader finds its thing in the same texture as before (env/quickBatch.ts): the first half says whose turn it is, place by place, the second
 * at which place each call begins. three.js knows nothing of this and hands over its lists as ever; here the third is added to them.
 */
export interface Together { (starts: Int32Array, many: Int32Array): void; /** False where the browser cannot do it: then every call is for one thing. */ on: boolean }
const lists = new WeakMap<Int32Array, Int32Array>();
/** `many` belongs to `starts`: so many of each. */
export const together = ((starts, many) => { lists.set(starts, many); }) as Together;
together.on = false;
/** All corners that a list draws. */
export function cornersOf(starts: Int32Array, counts: Int32Array, n: number): number {
  const many = lists.get(starts); let sum = 0;
  for (let i = 0; i < n; i++) sum += counts[i]! * (many?.[i] ?? 1);
  return sum;
}

interface MultiDraw {
  multiDrawElementsWEBGL(mode: number, counts: Int32Array, countsAt: number, type: number, starts: Int32Array, startsAt: number, n: number): void;
  multiDrawElementsInstancedWEBGL?(mode: number, counts: Int32Array, countsAt: number, type: number, starts: Int32Array, startsAt: number, many: Int32Array, manyAt: number, n: number): void;
}
const taught = new WeakSet<object>();
/** Before the first picture, and again when the card has forgotten everything: then it is another object. `more`: so many corners were drawn that the renderer does not know of. */
export function drawTogether(multi: MultiDraw | null, more: (corners: number) => void): void {
  together.on = typeof multi?.multiDrawElementsInstancedWEBGL === 'function';
  if (!multi || !together.on || taught.has(multi)) return;
  taught.add(multi);
  const plain = multi.multiDrawElementsWEBGL.bind(multi), all = multi.multiDrawElementsInstancedWEBGL!.bind(multi);
  multi.multiDrawElementsWEBGL = (mode, counts, countsAt, type, starts, startsAt, n) => {
    const many = lists.get(starts);
    if (!many) { plain(mode, counts, countsAt, type, starts, startsAt, n); return; }
    all(mode, counts, countsAt, type, starts, startsAt, many, 0, n);
    let corners = 0; for (let i = 0; i < n; i++) corners += counts[i]! * (many[i]! - 1);
    more(corners);
  };
}

/** Everything in a batch asks for its thing by the number of the call; that is now only where the call begins. */
const ASKS = 'float getIndirectIndex( const in int i ) {';
if (!THREE.ShaderChunk.batching_pars_vertex.includes('batchPlace')) {
  if (!THREE.ShaderChunk.batching_pars_vertex.includes(ASKS)) throw new Error('three.js reads its lists in another way now: see together.ts');
  THREE.ShaderChunk.batching_pars_vertex = THREE.ShaderChunk.batching_pars_vertex.replace(ASKS, `int batchPlace( const in int call ) {
	ivec2 size = textureSize( batchingIdTexture, 0 ); int at = size.x * size.y / 2 + call;
	return int( texelFetch( batchingIdTexture, ivec2( at % size.x, at / size.x ), 0 ).r ) + gl_InstanceID;
}
${ASKS}`);
  const chunks = THREE.ShaderChunk as unknown as Record<string, string>;
  for (const [chunk, of] of [['batching_vertex', 'mat4 batchingMatrix'], ['color_vertex', 'vColor *= getBatchingColor']] as const) {
    const was = chunks[chunk] ?? '';
    if (!was.includes('getIndirectIndex( gl_DrawID )') || !was.includes(of)) throw new Error('three.js reads its lists in another way now: see together.ts');
    chunks[chunk] = chunk === 'batching_vertex'
      ? was.replace(of, `int batchAt = batchPlace( gl_DrawID );\n\t${of}`).replace('getIndirectIndex( gl_DrawID )', 'getIndirectIndex( batchAt )')
      : was.replace('getIndirectIndex( gl_DrawID )', 'getIndirectIndex( batchPlace( gl_DrawID ) )');
  }
}
