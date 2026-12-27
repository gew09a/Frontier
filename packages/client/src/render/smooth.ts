import * as THREE from 'three';

/**
 * Smooth edges without the finish. Whether the page's own canvas smooths its edges is asked once, when it is made, and with the finish on it
 * did so for nothing: the finish has a smooth picture of its own and lays it on the canvas as one sheet, which has no edges, and still every
 * point of the canvas was kept four times and brought together again. So where the finish may be wanted the canvas is a plain one, and while the
 * finish is off the edges are smoothed here.
 */
export interface Smooth { render(scene: THREE.Scene, camera: THREE.Camera): void; setSize(width: number, height: number): void; dispose(): void }

/** Throws if this machine cannot do it. */
export function createSmooth(gl: THREE.WebGLRenderer): Smooth {
  const picture = new THREE.WebGLRenderTarget(1, 1, { samples: Math.min(4, gl.capabilities.maxSamples), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  // Colours of the display, as on the screen itself: see createFinish.
  picture.texture.colorSpace = THREE.SRGBColorSpace; picture.texture.internalFormat = 'RGBA8';
  (picture as THREE.WebGLRenderTarget & { isXRRenderTarget?: boolean }).isXRRenderTarget = true;
  const material = new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D tMap;\nvoid main() { gl_FragColor = vec4( texelFetch( tMap, ivec2( gl_FragCoord.xy ), 0 ).rgb, 1.0 ); }',
    uniforms: { tMap: { value: picture.texture } }, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material), stage = new THREE.Scene(), eye = new THREE.Camera();
  sheet.frustumCulled = false; stage.add(sheet);
  return {
    setSize(w, h) { picture.setSize(w, h); },
    render(scene, camera) {
      gl.setRenderTarget(picture);
      gl.render(scene, camera);
      const shadows = gl.shadowMap.autoUpdate, clear = gl.autoClear;
      gl.shadowMap.autoUpdate = false; gl.autoClear = false;
      gl.setRenderTarget(null);
      gl.render(stage, eye);
      gl.shadowMap.autoUpdate = shadows; gl.autoClear = clear;
    },
    dispose() { picture.dispose(); material.dispose(); sheet.geometry.dispose(); },
  };
}
