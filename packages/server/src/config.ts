import { fileURLToPath } from 'node:url';

/** Everything the process needs to know at boot. Parsed once, here; nothing else reads env. */
export interface ServerConfig {
  port: number;
  host: string;
  production: boolean;
  /** Sandbox without persistence. Must be asked for explicitly. */
  ephemeral: boolean;
  /** PostgreSQL connection string. Null only in the sandbox. */
  databaseUrl: string | null;
  /** Apply pending migrations at startup. Production has to ask for it. */
  autoMigrate: boolean;
  /** How long play may go on without being able to save before the server gives up. */
  dbDownLimitMs: number;
  /** Behind a reverse proxy: take the client address from X-Forwarded-For. */
  trustProxy: boolean;
  /** Multiplies the login and request limits. */
  rateLimitScale: number;
  devCommands: boolean;
  /** Dev only: added round-trip time, half each way. */
  simLatencyMs: number;
  /** Dev only: random extra delay per direction, 0..n ms. Order is preserved. */
  simJitterMs: number;
  /** Real milliseconds per game day. */
  dayMs: number;
  /** Opens the admin API (/api/admin). Null: there is none. */
  adminToken: string | null;
  /** Built client to serve, or null (Vite serves it in dev). */
  staticDir: string | null;
}

/** A configuration the server refuses to run with. */
export class ConfigError extends Error {}

function int(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number, min = 0): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isInteger(v) || v < min || v > max) throw new ConfigError(`${name} must be an integer between ${min} and ${max}, got "${raw}"`);
  return v;
}

function positive(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!(v > 0 && v <= max)) throw new ConfigError(`${name} must be a number above 0 and up to ${max}, got "${raw}"`);
  return v;
}

function flag(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const raw = env[name]?.toLowerCase();
  if (raw === undefined || raw === '') return fallback;
  if (['1', 'true', 'on', 'yes'].includes(raw)) return true;
  if (['0', 'false', 'off', 'no'].includes(raw)) return false;
  throw new ConfigError(`${name} must be on or off, got "${raw}"`);
}

/** Settings from `.env` in the project folder. Real environment variables win. */
export function loadEnvFile(): void {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../../.env', import.meta.url)));
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw new ConfigError(`.env cannot be read: ${(err as Error).message}`);
  }
}

export function loadConfig(env: NodeJS.ProcessEnv, argv: readonly string[]): ServerConfig {
  const production = env.NODE_ENV === 'production';
  const ephemeral = argv.includes('--ephemeral');
  if (ephemeral && flag(env, 'REQUIRE_PERSISTENCE', false)) throw new ConfigError('--ephemeral is refused because REQUIRE_PERSISTENCE is on: this run is about saving.');
  const config: ServerConfig = {
    port: int(env, 'PORT', 8787, 65535),
    // Dev listens on this machine only: dev commands and a password-less sandbox are not for the LAN.
    host: env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
    production,
    ephemeral,
    databaseUrl: ephemeral ? null : env.DATABASE_URL || null,
    autoMigrate: flag(env, 'AUTO_MIGRATE', !production),
    dbDownLimitMs: int(env, 'DB_DOWN_LIMIT_MS', 60_000, 3_600_000, 1000),
    trustProxy: flag(env, 'TRUST_PROXY', false),
    // Dev listens on this machine only, and tests register accounts by the dozen.
    rateLimitScale: int(env, 'RATE_LIMIT_SCALE', production ? 1 : 10, 1000, 1),
    devCommands: flag(env, 'DEV_COMMANDS', !production),
    simLatencyMs: int(env, 'SIM_LATENCY_MS', 0, 5000),
    simJitterMs: int(env, 'SIM_JITTER_MS', 0, 2000),
    // Dev lives through a week in an evening; the real world takes real days.
    dayMs: 3_600_000 / positive(env, 'GAME_DAYS_PER_REAL_HOUR', production ? 1 / 24 : 1, 10_000),
    adminToken: env.ADMIN_TOKEN || null,
    staticDir: production ? fileURLToPath(new URL('../../client/dist', import.meta.url)) : null,
  };
  assertRunnable(config);
  return config;
}

/** Fail closed: also called by startServer, so no in-process caller can skip these rules. */
export function assertRunnable(c: Pick<ServerConfig, 'production' | 'ephemeral' | 'databaseUrl' | 'simLatencyMs' | 'simJitterMs'>): void {
  if (c.production && c.ephemeral) throw new ConfigError('--ephemeral is refused when NODE_ENV=production: nothing would be saved.');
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
