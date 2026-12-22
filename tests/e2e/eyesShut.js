/**
 * Runs in the page before the game does (serve.mjs puts it there), and only without a graphics card.
 *
 * Drawing in software takes most of a second per picture on a small machine, and a game that shows
 * one picture a second cannot be played, not even by a test. So the last step, filling the pixels of
 * the canvas, is left out until a test wants to look: `snap` and friends open the eyes for it. All
 * of the game's own work still happens every frame, and so do the drawings into textures.
 *
 * A frame rate measured with the eyes shut says nothing about how fast the game draws.
 * E2E_GPU=1 (a real card) and E2E_DRAW=1 leave this out altogether.
 */
(() => {
  let open = false;
  let texture = null;
  const gl = WebGL2RenderingContext.prototype;
  const wrap = (on, name) => {
    const real = on[name];
    if (typeof real === 'function') Object.defineProperty(on, name, { configurable: true, writable: true, value(...a) { if (open || texture) real.apply(this, a); } });
  };
  const bind = gl.bindFramebuffer;
  gl.bindFramebuffer = function (where, what) { if (where !== this.READ_FRAMEBUFFER) texture = what; bind.call(this, where, what); };
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(gl, name);
  const extension = gl.getExtension;
  const done = new WeakSet();
  gl.getExtension = function (name) {
    const e = extension.call(this, name);
    if (e && /multi_draw/i.test(name) && !done.has(e)) {
      done.add(e);
      for (const m of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) wrap(e, m);
    }
    return e;
  };
  window.__eyes = (on) => { open = on; };
})();
