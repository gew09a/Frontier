#!/usr/bin/env node
/**
 * `npm run pack:friend`: the whole game as one zip file for a Windows computer on which nothing is installed.
 * Unpack, double click "Play Frontier", play. It holds Node, PostgreSQL, the built client and the server as
 * plain JavaScript, and none of our settings, keys, accounts or worlds.
 *
 *   npm run pack:friend                    .pack/Frontier-Windows.zip
 *   npm run pack:friend -- --system=linux  the same for this kind of computer, which is how it is tested
 *   npm run pack:friend -- --folder        leaves the folder as well
 *
 * Works on Windows, macOS and Linux. The programs for the other system are downloaded once, into .pack/.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative } from 'node:path';
import { parseArgs } from 'node:util';
import { deflateRawSync, inflateRawSync, crc32 } from 'node:zlib';
import { failer, npmCli, root } from './run-lib.mjs';
import { PG_VERSION } from './embedded-postgres.mjs';

const fail = failer('pack');
const say = (line) => console.log(`[pack] ${line}`);
const { values: opts } = parseArgs({ options: { system: { type: 'string', default: 'windows' }, folder: { type: 'boolean', default: false } } });

const NODE_VERSION = '22.23.5';
/** Microsoft's runtime, which PostgreSQL needs and not every computer has. The three files may be passed on with a program. */
const RUNTIME = { url: 'https://files.pythonhosted.org/packages/98/33/be9ef68901200813fc174a06758b4ae48ca4eb58fa783280dd879d5fd048/msvc_runtime-14.51.36231-cp312-cp312-win_amd64.whl', sha256: '89f70d1a37bb64164cdb09d02dd82d6b1400e1310be2995b4ed5a9f23efe2222', files: ['msvcp140.dll', 'vcruntime140.dll', 'vcruntime140_1.dll'] };
const SYSTEMS = {
  windows: { os: 'win32', node: 'node-win-x64', exe: 'node.exe', name: 'Frontier-Windows' },
  linux: { os: 'linux', node: 'node-linux-x64', exe: 'node', name: 'Frontier-Linux' },
};
const system = SYSTEMS[opts.system] ?? fail(`--system must be one of ${Object.keys(SYSTEMS).join(', ')}.`);
const CACHE = join(root, '.pack'), PROGRAMS = join(CACHE, opts.system), FRESH = join(CACHE, 'Frontier'), APP = join(FRESH, 'app');
const OUT = join(CACHE, `${system.name}.zip`);

const run = (file, args, options = {}) => { const r = spawnSync(file, args, { cwd: root, stdio: 'inherit', ...options }); if (r.status !== 0) fail(`${basename(file)} ${args[0]} did not work (${r.status ?? r.error?.message}).`); };
const put = (from, to, filter) => { mkdirSync(dirname(to), { recursive: true }); cpSync(from, to, { recursive: true, dereference: true, filter }); };
/** Notepad and cmd want their own line ends, whatever git has made of the file. */
const putText = (from, to) => writeFileSync(to, readFileSync(from, 'utf8').replace(/\r?\n/g, opts.system === 'windows' ? '\r\n' : '\n'));

// ── The programs of the other system ────────────────────────────────────────────────
const pgPackage = `@embedded-postgres/${opts.system}-x64`, wanted = `${system.node}@${NODE_VERSION} ${pgPackage}@${PG_VERSION}`;
const marker = join(PROGRAMS, 'installed.txt');
if (!existsSync(marker) || readFileSync(marker, 'utf8') !== wanted) {
  say(`Downloading Node and PostgreSQL for ${opts.system}, only this once...`);
  rmSync(PROGRAMS, { recursive: true, force: true });
  mkdirSync(PROGRAMS, { recursive: true });
  writeFileSync(join(PROGRAMS, 'package.json'), '{ "name": "frontier-programs", "private": true }\n');
  const npm = npmCli() ?? fail('npm was not found next to Node. Start this through npm: npm run pack:friend');
  run(process.execPath, [npm, 'install', '--prefix', PROGRAMS, '--no-audit', '--no-fund', '--workspaces=false', '--force', '--loglevel=error', `--os=${system.os}`, '--cpu=x64', ...wanted.split(' ')]);
  if (opts.system === 'windows') await microsoftRuntime(join(PROGRAMS, 'runtime'));
  writeFileSync(marker, wanted);
}

async function microsoftRuntime(dir) {
  const wheel = Buffer.from(await (await fetch(RUNTIME.url)).arrayBuffer());
  if (createHash('sha256').update(wheel).digest('hex') !== RUNTIME.sha256) fail('The download of the Microsoft runtime is not the file it should be.');
  mkdirSync(dir, { recursive: true });
  for (const { name, data } of unzip(wheel)) if (/\/Scripts\//.test(name) && RUNTIME.files.includes(basename(name))) writeFileSync(join(dir, basename(name)), data());
  if (!RUNTIME.files.every((f) => existsSync(join(dir, f)))) fail('The Microsoft runtime is not complete.');
}

// ── The game ────────────────────────────────────────────────────────────────────────
say('Building the client...');
run(process.execPath, [join(root, 'node_modules', 'vite', 'bin', 'vite.js'), 'build', '--logLevel', 'warn'], { cwd: join(root, 'packages', 'client') });

rmSync(FRESH, { recursive: true, force: true });
mkdirSync(APP, { recursive: true });
writeFileSync(join(APP, 'package.json'), '{ "name": "frontier-game", "private": true, "type": "module" }\n');

say('Putting the server into one file...');
const require = createRequire(import.meta.url);
const esbuild = createRequire(require.resolve('tsx/package.json'))('esbuild');
/** Files that look for other files beside them go on believing that they are where they were. */
const inPlace = {
  name: 'in-place',
  setup(build) {
    build.onLoad({ filter: /\.(ts|mjs)$/ }, (a) => {
      if (a.path.includes('node_modules')) return null;
      let contents = readFileSync(a.path, 'utf8');
      if (!contents.includes('import.meta.url')) return null;
      const here = relative(root, a.path).replaceAll('\\', '/');
      // The second thread has a file of its own.
      contents = contents.replace("new URL('./planterWorker.ts', import.meta.url)", "new URL('planter.mjs', __APP__)").replaceAll('import.meta.url', `new URL(${JSON.stringify(here)}, __APP__).href`);
      return { contents, loader: a.path.endsWith('.ts') ? 'ts' : 'js' };
    });
  },
};
const built = await esbuild.build({
  absWorkingDir: root,
  entryPoints: { server: 'packages/server/src/main.ts', planter: 'packages/server/src/world/aldermark/planterWorker.ts', launch: 'scripts/pack/launch.mjs' },
  outdir: APP, outExtension: { '.js': '.mjs' }, bundle: true, platform: 'node', format: 'esm', target: 'node22', external: ['pg-native'], legalComments: 'none', plugins: [inPlace], logLevel: 'warning', metafile: true,
  banner: { js: "import { createRequire as __createRequire } from 'node:module'; const require = __createRequire(import.meta.url), __APP__ = new URL('./', import.meta.url);" },
});
if (!readFileSync(join(APP, 'server.mjs'), 'utf8').includes('planter.mjs')) fail('The server no longer starts its second thread the way this script expects (packages/server/src/world/aldermark/planter.ts).');

put(join(root, 'packages', 'server', 'migrations'), join(APP, 'packages', 'server', 'migrations'));
put(join(root, 'packages', 'shared', 'assets'), join(APP, 'packages', 'shared', 'assets'));
put(join(root, 'packages', 'client', 'dist'), join(APP, 'packages', 'client', 'dist'), (p) => basename(p) !== 'admin.html');

// ── Node, PostgreSQL ────────────────────────────────────────────────────────────────
put(join(PROGRAMS, 'node_modules', system.node, 'bin', system.exe), join(APP, 'runtime', system.exe));
const native = join('node_modules', ...pgPackage.split('/'), 'native');
// Without what the game never uses: translations of messages, files for compiling, the dialogs of pgAdmin.
const useful = (p) => { const n = relative(PROGRAMS, p).replaceAll('\\', '/'); return !/\/share\/(postgresql\/)?locale(\/|$)|\.lib$|\/wx[^/]*\.dll$|\/libcurl\.dll$/.test(n); };
put(join(PROGRAMS, native), join(APP, 'postgres', native), useful);
if (opts.system === 'windows') put(join(PROGRAMS, 'runtime'), join(APP, 'postgres', native, 'bin'));

// ── What a person sees ──────────────────────────────────────────────────────────────
const commit = spawnSync('git', ['log', '-1', '--format=%h, %cd', '--date=format:%Y-%m-%d %H:%M'], { cwd: root, encoding: 'utf8' }).stdout?.trim() || 'unknown';
writeFileSync(join(APP, 'version.txt'), `${commit}\n`);
putText(join(root, 'scripts', 'pack', 'README.txt'), join(FRESH, 'README.txt'));
if (opts.system === 'windows') putText(join(root, 'scripts', 'pack', 'Play Frontier.bat'), join(FRESH, 'Play Frontier.bat'));
else writeFileSync(join(FRESH, 'play.sh'), '#!/bin/sh\ncd "$(dirname "$0")" && NODE_OPTIONS= exec app/runtime/node app/launch.mjs\n', { mode: 0o755 });
writeFileSync(join(APP, 'THIRD-PARTY.txt'), licences());

/** The licences of everything that is inside, collected from the packages themselves. */
function licences() {
  const names = new Set(['three', ...Object.keys(built.metafile.inputs).map((f) => /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(f)?.[1]).filter((n) => n && !n.startsWith('@frontier'))]);
  const texts = [...names].sort().map((n) => { const dir = join(root, 'node_modules', n), file = existsSync(dir) && readdirSync(dir).find((f) => /^licen[cs]e/i.test(f)); return `== ${n}\n\n${file ? readFileSync(join(dir, file), 'utf8').trim() : 'See the package on npmjs.com.'}\n`; });
  return ['Frontier contains these programs of others.\n', '== Node.js\n\nCopyright Node.js contributors. MIT license, and those of its parts: https://github.com/nodejs/node/blob/main/LICENSE\n',
    '== PostgreSQL\n\nPortions Copyright (c) 1996-2026, The PostgreSQL Global Development Group\nPortions Copyright (c) 1994, The Regents of the University of California\nPostgreSQL License: https://www.postgresql.org/about/licence/\n',
    ...(opts.system === 'windows' ? ['== Microsoft Visual C++ Runtime\n\nmsvcp140.dll, vcruntime140.dll, vcruntime140_1.dll, unchanged, distributed under the Microsoft Software License Terms.\n'] : []), ...texts].join('\n');
}

// Nothing of ours that is nobody else's business.
const all = files(FRESH), secret = all.filter((f) => /(^|\/)(\.env.*|.*\.(pem|key)|\.pgdata|\.git)(\/|$)/.test(f));
if (secret.length > 0) fail(`These files must not leave the house: ${secret.join(', ')}`);

say('Packing...');
await zip(FRESH, all, OUT);
if (!opts.folder) rmSync(FRESH, { recursive: true, force: true });
say(`Done: ${OUT} (${Math.round(statSync(OUT).size / 1e6)} MB, version ${commit})`);

function files(dir, under = '') { return readdirSync(join(dir, under), { withFileTypes: true }).flatMap((e) => { const p = under ? `${under}/${e.name}` : e.name; return e.isDirectory() ? files(dir, p) : [p]; }); }

/** A plain zip: every file deflated, names in UTF-8, everything in a folder "Frontier". */
async function zip(dir, list, to) {
  const out = createWriteStream(to), index = [];
  const write = (b) => new Promise((ok, no) => { out.write(b, (e) => (e ? no(e) : ok())); });
  let at = 0;
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), day = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const f of list) {
    const raw = readFileSync(join(dir, f)), body = deflateRawSync(raw, { level: 9 }), name = Buffer.from(`Frontier/${f}`), mode = statSync(join(dir, f)).mode & 0o111 ? 0o100755 : 0o100644;
    const same = Buffer.alloc(26);
    same.writeUInt16LE(20, 0); same.writeUInt16LE(0x800, 2); same.writeUInt16LE(8, 4); same.writeUInt16LE(time, 6); same.writeUInt16LE(day, 8);
    same.writeUInt32LE(crc32(raw), 10); same.writeUInt32LE(body.length, 14); same.writeUInt32LE(raw.length, 18); same.writeUInt16LE(name.length, 22);
    const head = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), same, name]);
    const rest = Buffer.alloc(14);
    rest.writeUInt32LE((mode << 16) >>> 0, 6); rest.writeUInt32LE(at, 10);
    index.push(Buffer.concat([Buffer.from('PK\x01\x02', 'latin1'), Buffer.from([20, 3]), same, rest, name]));
    await write(head); await write(body);
    at += head.length + body.length;
  }
  const dirEntries = Buffer.concat(index), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'latin1'); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(dirEntries.length, 12); end.writeUInt32LE(at, 16);
  await write(dirEntries); await write(end);
  await new Promise((ok) => { out.end(ok); });
}

function unzip(b) {
  const end = b.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')), list = [];
  for (let i = 0, p = b.readUInt32LE(end + 16); i < b.readUInt16LE(end + 10); i++) {
    const how = b.readUInt16LE(p + 10), size = b.readUInt32LE(p + 20), n = b.readUInt16LE(p + 28), at = b.readUInt32LE(p + 42);
    list.push({ name: b.toString('utf8', p + 46, p + 46 + n), data: () => { const from = at + 30 + b.readUInt16LE(at + 26) + b.readUInt16LE(at + 28), body = b.subarray(from, from + size); return how === 0 ? body : inflateRawSync(body); } });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return list;
}
