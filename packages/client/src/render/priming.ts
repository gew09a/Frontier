import * as THREE from 'three';

/**
 * The first time something is drawn is the dearest: only then its numbers go to the graphics card, and only then most drivers
 * finish the program that draws it. A country with everybody in it is a second and more of that in a single picture. So whatever
 * has never been drawn is drawn once out of sight, a few things at a time, behind the cover or while somebody types his name.
 */
export interface Primer {
  /** Goes on for about so many ms. True: there is nothing under `root` any more that the card has not drawn. */
  work(root: THREE.Object3D, fog: THREE.Fog, camera: THREE.Camera, ms: number): boolean;
  dispose(): void;
}

/** In one go at most: so many bytes of new numbers, so many things. */
const BYTES = 5e6, THINGS = 32;
const SIDE = 32;
type Drawn = THREE.Mesh;

export function createPrimer(gl: THREE.WebGLRenderer): Primer {
  // Told apart from the real picture by nothing a program depends on: see createFinish.
  const target = new THREE.WebGLRenderTarget(SIDE, SIDE, { samples: Math.min(4, gl.capabilities.maxSamples) });
  target.texture.colorSpace = THREE.SRGBColorSpace; target.texture.internalFormat = 'RGBA8';
  (target as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
  const stage = new THREE.Scene(), done = new WeakSet<object>(), sent = new WeakSet<object>(), pixel = new Uint8Array(4);
  stage.matrixWorldAutoUpdate = false;
  let queue: Drawn[] = [], lights: THREE.Object3D[] = [], of: THREE.Object3D | null = null;

  const gather = (root: THREE.Object3D): void => {
    of = root; queue = []; lights = [];
    root.updateMatrixWorld();
    root.traverse((o) => {
      const m = o as Drawn & { isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
      if ((m.isMesh || m.isPoints || m.isLine || m.isSprite) && !done.has(o) && m.geometry) queue.push(m);
    });
    // How many lights there are is part of a program, so it has to be the same ones.
    root.traverseVisible((o) => { if ((o as THREE.Light).isLight) lights.push(o); });
  };
  const weight = (m: Drawn): number => {
    let n = 0;
    for (const a of [...Object.values(m.geometry.attributes), ...(m.geometry.index ? [m.geometry.index] : [])]) {
      const array = (a as THREE.BufferAttribute).array as { byteLength?: number } | undefined;
      if (array?.byteLength && !sent.has(array)) { n += array.byteLength; sent.add(array); }
    }
    return n;
  };
  /** Since it was put on the list it may have gone, or its bones with whoever wore it: the card would choke on that, and on all that is drawn with it. */
  const boneless = (m: Drawn): boolean => (m as THREE.SkinnedMesh).isSkinnedMesh && !(m as THREE.SkinnedMesh).skeleton?.boneTexture;
  const under = (o: THREE.Object3D | null, root: THREE.Object3D): boolean => { while (o && o !== root) o = o.parent; return o !== null; };
  /** Behind a stage nobody owns: the things keep their parents and their places. */
  const draw = (things: readonly Drawn[], fog: THREE.Fog, camera: THREE.Camera): void => {
    const was = things.map((m) => [m.visible, m.frustumCulled] as const), { autoUpdate, needsUpdate } = gl.shadowMap;
    let failed: unknown = null;
    stage.fog = fog; stage.children = [...lights, ...things];
    for (const m of things) { m.visible = true; m.frustumCulled = false; }
    // Shadows are drawn by the two or three real pictures that follow, still behind the cover.
    gl.shadowMap.autoUpdate = gl.shadowMap.needsUpdate = false;
    try {
      gl.setRenderTarget(target);
      gl.render(stage, camera);
      // Without a question nobody waits for the answer, and the work would be done in the first picture after all.
      gl.readRenderTargetPixels(target, 0, 0, 1, 1, pixel);
    } catch (err) { failed = err ?? true; } finally {
      gl.setRenderTarget(null);
      gl.shadowMap.autoUpdate = autoUpdate; gl.shadowMap.needsUpdate = needsUpdate;
      things.forEach((m, i) => { [m.visible, m.frustumCulled] = was[i]!; });
      stage.children = [];
    }
    if (failed === null) return;
    // One that cannot be drawn must not take the others with it: they would be counted as drawn.
    if (things.length > 1) for (const m of things) draw([m], fog, camera);
    else console.warn('something could not be drawn ahead of time', things[0]?.name, failed);
  };

  return {
    work(root, fog, camera, ms) {
      const stop = performance.now() + ms;
      do {
        if (queue.length === 0 || of !== root) { gather(root); if (queue.length === 0) return true; }
        const now: Drawn[] = [];
        for (let bytes = 0; queue.length > 0 && bytes < BYTES && now.length < THINGS;) { const m = queue.pop()!; if (!under(m, root)) continue; done.add(m); if (boneless(m)) continue; bytes += weight(m); now.push(m); }
        if (now.length > 0) draw(now, fog, camera);
      } while (performance.now() < stop);
      return false;
    },
    dispose() { target.dispose(); queue = []; },
  };
}
