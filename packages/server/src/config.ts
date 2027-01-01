import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { AT_HOME, ZONES, type ZoneId } from '@frontier/shared';
import { nameKey } from '@frontier/shared/validation';
import { worldUrl } from './db/worldSchema.ts';

/** Put in by scripts/bundle.mjs. */
declare const __BUILT_AT__: number | undefined;

/** Everything the process needs to know at boot. Parsed once, here; nothing else reads env. */
export interface ServerConfig {
  port: number;
  host: string;
  production: boolean;
  /** Sandbox without persistence. Must be asked for explicitly. */
  ephemeral: boolean;
  /** Nothing but the Proving Ground (world/proving/): a server of its own, online as well, that saves nothing and is given no database. */
  proving: boolean;
  /** Where that server is, for the start screen of this one. Null: nobody is told of it. */
  arenaUrl: string | null;
  /** Zone new characters begin in. Null: decided by the server (see server.ts). */
  startZone: ZoneId | null;
  /** PostgreSQL connection string. Null only in the sandbox. */
  databaseUrl: string | null;
  /** Apply pending migrations at startup. Production has to ask for it. */
  autoMigrate: boolean;
  /** Wait for a server that is already playing this world, instead of taking the world from it. See db/ownership.ts. */
  waitForWorld: boolean;
  /** When this server was built (scripts/bundle.mjs), in milliseconds. 0 when it runs from its sources. */
  builtAt: number;
  /** How long play may go on without being able to save before the server gives up. */
  dbDownLimitMs: number;
  /** Behind a reverse proxy: take the client address from X-Forwarded-For. */
  trustProxy: boolean;
  /** Multiplies the login and request limits. */
  rateLimitScale: number;
  /** Game connections one address may hold. Families and classrooms share one. */
  maxSocketsPerAddress: number;
  devCommands: boolean;
  /** Names of characters, as nameKey writes them: whoever's account owns one has the dev commands that touch only himself, also where devCommands is off (dev/own.ts). */
  devCharacters: readonly string[];
  /** Dev only: added round-trip time, half each way. */
  simLatencyMs: number;
  /** Dev only: random extra delay per direction, 0..n ms. Order is preserved. */
  simJitterMs: number;
  /** Real milliseconds per game day. */
  dayMs: number;
  /** Settlements of the continent are raided from time to time. */
  townRaids: boolean;
  /** Opens the admin API (/api/admin). Null: there is none. */
  adminToken: string | null;
  /** The dungeon master. */
  dm: DmConfig;
  /** Start the second world beside this one (neighbour.ts). Off unless somebody asks for it: it wants a quarter of a gigabyte more. */
  secondWorld: boolean;
  /** Trees, plants and buildings of the art team, where the page has any (LAND=new). The page hears of it from /api/config. */
  newLand: boolean;
  /** Everybody keeps the bodies we have made ourselves, also where the page has the art team's: the first world online and in a package, unless FIRST_WORLD_ART says otherwise. */
  oldBodies: boolean;
  /** Where a client in development writes down once a minute how smoothly it ran. Null: nowhere, and nobody is asked. */
  frameLog: string | null;
  /** Built client to serve, or null (Vite serves it in dev). */
  staticDir: string | null;
}

export interface DmConfig {
  /** Game days between two proposals made without being asked. 0: none. They wait for approval like all others. */
  everyDays: number;
  /** Null: only the built-in dungeon master. Never logged, never sent to a browser. */
  openAiKey: string | null;
  openAiModel: string;
  openAiBaseUrl: string;
}
export const DM_DEFAULTS: DmConfig = { everyDays: 0, openAiKey: null, openAiModel: 'gpt-6.3-astra', openAiBaseUrl: 'https://api.openai.com' };

export const MAX_SOCKETS_PER_ADDRESS = 20;

/** A configuration the server refuses to run with. */
export class ConfigError extends Error {}

function int(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number, min = 0): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isInteger(v) || v < min || v > max) throw new ConfigError(`${name} must be an integer between ${min} and ${max}, got "${raw}"`);
  return v;
}

function days(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!(v === 0 || (v >= 0.01 && v <= 365))) throw new ConfigError(`${name} must be 0 (off) or a number of game days between 0.01 and 365, got "${raw}"`);
  return v;
}

/** The key is sent there, so it has to be a place that can keep a secret. */
function apiAddress(env: NodeJS.ProcessEnv, name: string, fallback: string): string {
  const raw = env[name];
  if (!raw) return fallback;
  const url = URL.parse(raw), here = url !== null && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!url || !(url.protocol === 'https:' || (url.protocol === 'http:' && here))) throw new ConfigError(`${name} must be an https:// address (http:// only on this machine)`);
  return raw;
}

function positive(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!(v > 0 && v <= max)) throw new ConfigError(`${name} must be a number above 0 and up to ${max}, got "${raw}"`);
  return v;
}

function zone(env: NodeJS.ProcessEnv, name: string, fallback: ZoneId): ZoneId {
  const raw = env[name];
  if (!raw) return fallback;
  if (!Object.hasOwn(ZONES, raw)) throw new ConfigError(`${name} must be one of ${Object.keys(ZONES).join(', ')}, got "${raw}"`);
  return raw as ZoneId;
}

function flag(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const raw = env[name]?.toLowerCase();
  if (raw === undefined || raw === '') return fallback;
  if (['1', 'true', 'on', 'yes'].includes(raw)) return true;
  if (['0', 'false', 'off', 'no'].includes(raw)) return false;
  throw new ConfigError(`${name} must be on or off, got "${raw}"`);
}

/** `new` or `old`, as in the address of a page, or on and off like everything else. */
const newLand = (env: NodeJS.ProcessEnv): boolean => (env.LAND === 'new' ? true : env.LAND === 'old' ? false : flag(env, 'LAND', false));

/** Settings from `.env` in the project folder. Real environment variables win. */
export function loadEnvFile(file = fileURLToPath(new URL('../../../.env', import.meta.url))): void {
  let bytes: Buffer;
  try { bytes = readFileSync(file); } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw new ConfigError(`.env cannot be read: ${(err as Error).message}`);
  }
  // What PowerShell writes with `>`. Read as UTF-8, every setting in it would silently be missing.
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) throw new ConfigError('.env is saved as UTF-16. Save it as UTF-8.');
  // The decoder also removes the mark that some Windows editors put in front, which would become a part of the first name.
  for (const [name, value] of Object.entries(parseEnv(new TextDecoder().decode(bytes)))) process.env[name] ??= value;
}

export function loadConfig(env: NodeJS.ProcessEnv, argv: readonly string[]): ServerConfig {
  const production = env.NODE_ENV === 'production';
  const proving = flag(env, 'PROVING', false), ephemeral = proving || argv.includes('--ephemeral');
  if (proving && AT_HOME) throw new ConfigError('PROVING=1 plays by the rules of the second world: set WORLD=frontline as well. npm start does that by itself.');
  // It saves nothing. Whoever has given it a database has mixed it up with the game, and would wonder where his players are.
  if (proving && env.DATABASE_URL) throw new ConfigError('PROVING=1 saves nothing and must not be given a database: take DATABASE_URL away from this server.');
  if (ephemeral && flag(env, 'REQUIRE_PERSISTENCE', false)) throw new ConfigError('--ephemeral is refused because REQUIRE_PERSISTENCE is on: this run is about saving.');
  const artHere = !AT_HOME || flag(env, 'FIRST_WORLD_ART', !production);
  const config: ServerConfig = {
    port: int(env, 'PORT', 8787, 65535),
    // Dev listens on this machine only: dev commands and a password-less sandbox are not for the LAN.
    host: env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
    production,
    ephemeral, proving, arenaUrl: apiAddress(env, 'ARENA_URL', '') || null,
    startZone: proving ? 'proving_pit' : zone(env, 'START_ZONE', 'briarvale'),
    databaseUrl: ephemeral ? null : worldUrl(env.DATABASE_URL),
    autoMigrate: flag(env, 'AUTO_MIGRATE', !production),
    builtAt: typeof __BUILT_AT__ === 'number' ? __BUILT_AT__ : 0,
    waitForWorld: flag(env, 'WAIT_FOR_WORLD', production),
    dbDownLimitMs: int(env, 'DB_DOWN_LIMIT_MS', 60_000, 3_600_000, 1000),
    trustProxy: flag(env, 'TRUST_PROXY', false),
    // Dev listens on this machine only, and tests register accounts by the dozen.
    rateLimitScale: int(env, 'RATE_LIMIT_SCALE', production ? 1 : 10, 1000, 1),
    maxSocketsPerAddress: int(env, 'MAX_SOCKETS_PER_ADDRESS', MAX_SOCKETS_PER_ADDRESS, 1000, 1),
    devCommands: flag(env, 'DEV_COMMANDS', !production),
    devCharacters: (env.DEV_CHARACTERS ?? '').split(',').map((n) => nameKey(n.trim())).filter((n) => n !== ''),
    simLatencyMs: int(env, 'SIM_LATENCY_MS', 0, 5000),
    simJitterMs: int(env, 'SIM_JITTER_MS', 0, 2000),
    // Dev lives through a week in an evening; the real world takes real days.
    dayMs: 3_600_000 / positive(env, 'GAME_DAYS_PER_REAL_HOUR', production ? 1 / 24 : 1, 10_000),
    townRaids: flag(env, 'TOWN_RAIDS', false),
    adminToken: env.ADMIN_TOKEN || null,
    dm: {
      everyDays: days(env, 'DM_EVERY_DAYS', production ? 7 : DM_DEFAULTS.everyDays),
      openAiKey: env.OPENAI_API_KEY?.trim() || null, openAiModel: env.OPENAI_MODEL || DM_DEFAULTS.openAiModel, openAiBaseUrl: apiAddress(env, 'OPENAI_BASE_URL', DM_DEFAULTS.openAiBaseUrl),
    },
    secondWorld: AT_HOME && flag(env, 'SECOND_WORLD', false),
    newLand: artHere && newLand(env), oldBodies: !artHere,
    frameLog: flag(env, 'DEV_COMMANDS', !production) ? fileURLToPath(new URL('../../../perf.log', import.meta.url)) : null,
    staticDir: production ? fileURLToPath(new URL('../../client/dist', import.meta.url)) : null,
  };
  assertRunnable(config);
  return config;
}

/** Fail closed: also called by startServer, so no in-process caller can skip these rules. */
export function assertRunnable(c: Pick<ServerConfig, 'production' | 'ephemeral' | 'databaseUrl' | 'simLatencyMs' | 'simJitterMs'> & { proving?: boolean }): void {
  if (c.production && c.ephemeral && !c.proving) throw new ConfigError('--ephemeral is refused when NODE_ENV=production: nothing would be saved.');
  if (c.production && (c.simLatencyMs > 0 || c.simJitterMs > 0)) throw new ConfigError('SIM_LATENCY_MS and SIM_JITTER_MS are for development only.');
  if (!c.ephemeral && !c.databaseUrl) throw new ConfigError('DATABASE_URL is not set, so nothing could be saved. Use `npm run dev`, or set it (see .env.example). For the sandbox without saving: npm run sandbox.');
}

export const ADMIN_TOKEN_MIN = 24;

/**
 * Whether there is an admin API, decided in one place: also startServer goes through here. The
 * token is the only thing between the internet and the fate of the world, so a guessable one is
 * worse than none. Development listens on this machine only and may use any.
 */
export function usableAdminToken(c: Pick<ServerConfig, 'production' | 'adminToken'>, log: (line: string) => void): string | null {
  if (c.adminToken === null || !c.production || c.adminToken.length >= ADMIN_TOKEN_MIN) return c.adminToken;
  log(`the admin API stays off: ADMIN_TOKEN has fewer than ${ADMIN_TOKEN_MIN} characters. Make a good one with: node -p "crypto.randomBytes(32).toString('base64url')"`);
  return null;
}
