/**
 * Puts the server into plain JavaScript files that need no loader and no node_modules: one for the server,
 * one for its second thread. Used by `npm run build` (scripts/build-server.mjs) and `npm run pack:friend`.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { root } from './run-lib.mjs';

const require = createRequire(import.meta.url);

/** Files that look for other files beside them go on believing that they are where they were. */
const inPlace = {
  name: 'in-place',
  setup(build) {
    build.onLoad({ filter: /\.(ts|mjs)$/ }, (a) => {
      if (a.path.includes('node_modules')) return null;
      let contents = readFileSync(a.path, 'utf8');
      if (!contents.includes('import.meta.url')) return null;
      const here = relative(root, a.path).replaceAll('\\', '/');
      // The second thread has a file of its own, and that one needs no loader.
      contents = contents.replace("new URL('./planterWorker.ts', import.meta.url)", "new URL('planter.mjs', __HERE__)").replace('process.features.typescript', 'true').replaceAll('import.meta.url', `new URL(${JSON.stringify(here)}, __APP__).href`);
      return { contents, loader: a.path.endsWith('.ts') ? 'ts' : 'js' };
    });
  },
};

/**
 * `app`: the way from the finished files to the folder that holds `packages/`. `more`: further programs to make
 * the same way. Returns esbuild's metafile.
 */
export async function bundleServer({ out, app, more = {} }) {
  const esbuild = createRequire(require.resolve('tsx/package.json'))('esbuild');
  const built = await esbuild.build({
    absWorkingDir: root,
    entryPoints: { server: 'packages/server/src/main.ts', planter: 'packages/server/src/world/aldermark/planterWorker.ts', ...more },
    outdir: out, outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', target: 'node22', external: ['pg-native'], legalComments: 'none', plugins: [inPlace], logLevel: 'warning', metafile: true,
    // Of two servers that want the same world the younger build gets it (packages/server/src/db/ownership.ts).
    define: { __BUILT_AT__: String(Date.now()) },
    banner: { js: `import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url), __HERE__ = import.meta.url, __APP__ = new URL(${JSON.stringify(app)}, __HERE__);` },
  });
  // One letter that is none of the plain ones, and Node keeps the whole program at two bytes a letter: seven megabytes for lines drawn in comments.
  for (const f of readdirSync(out).filter((n) => n.endsWith('.mjs'))) writeFileSync(join(out, f), readFileSync(join(out, f), 'utf8').replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`));
  if (!readFileSync(join(out, 'server.mjs'), 'utf8').includes('planter.mjs')) throw new Error('The server no longer starts its second thread the way scripts/bundle.mjs expects (packages/server/src/world/aldermark/planter.ts).');
  return built.metafile;
}

/** Whether something the server is made of has been changed after `time`. */
export const changedSince = (time, dirs = ['packages/server/src', 'packages/shared/src']) => dirs.some((dir) => readdirSync(join(root, dir), { recursive: true, withFileTypes: true }).some((e) => e.isFile() && statSync(join(e.parentPath, e.name)).mtimeMs > time));
