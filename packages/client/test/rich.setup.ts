/** `WORLD=rich npx vitest run`: every test of the client once more, in the world that is painted by hand (render/materials/way.ts). */
Object.assign(globalThis, { location: new URL('http://localhost/?look=p') });
