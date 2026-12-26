/** The client as a very weak machine opens it (render/graphics.ts). Imported first, before anything asks. */
Object.assign(globalThis, { location: new URL('http://localhost/?graphics=potato') });
