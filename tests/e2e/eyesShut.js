/**
 * Runs in the page before the game does (serve.mjs puts it there), and only without a graphics card.
 *
 * Drawing in software takes most of a second per picture on a small machine, and a game that shows
 * one picture a second cannot be played, not even by a test. So the last step, filling the pixels of
 * the canvas, is left out until a test wants to look: `snap` and friends open the eyes for it. All
 * of the game's own work still happens every frame, and so do the drawings into textures, except
 * the one the whole picture goes into before it is finished (render/finish.ts).
 *
 * A frame rate measured with the eyes shut says nothing about how fast the game draws.
 * E2E_GPU=1 (a real card) and E2E_DRAW=1 leave this out altogether.
 */
(() => {
  let open = false;
  /** Not even the shadows: for measuring what our own code needs, on a machine whose processor also paints. */
  let blind = false;
  let texture = null, width = 0;
  /** The picture and what is made of it: as wide as the canvas, or that halved a few times. */
  const picture = (g) => { for (let i = 0; i < 7; i++) if (width === g.canvas.width >> i) return true; return false; };
  const gl = WebGL2RenderingContext.prototype;
  const wrap = (on, name) => {
    const real = on[name];
    if (typeof real === 'function') Object.defineProperty(on, name, { configurable: true, writable: true, value(...a) { if (open || (!blind && texture && !picture(this.canvas ? this : game))) real.apply(this, a); } });
  };
  const viewport = gl.viewport;
  gl.viewport = function (x, y, w, h) { width = w; viewport.call(this, x, y, w, h); };
  const bind = gl.bindFramebuffer;
  gl.bindFramebuffer = function (where, what) { if (where !== this.READ_FRAMEBUFFER) texture = what; bind.call(this, where, what); };
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) wrap(gl, name);
  // An extension does not know its canvas; there is only one.
  let game = null;
  const extension = gl.getExtension;
  const done = new WeakSet();
  gl.getExtension = function (name) {
    const e = extension.call(this, name);
    game = this;
    if (e && /multi_draw/i.test(name) && !done.has(e)) {
      done.add(e);
      for (const m of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) wrap(e, m);
    }
    return e;
  };
  window.__eyes = (on) => { open = on; };
  window.__blind = (on) => { blind = on; };
})();
