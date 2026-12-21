import { fileURLToPath } from 'node:url';

/** Everything the process needs to know at boot. Parsed once, here; nothing else reads env. */
export interface ServerConfig {
  port: number;
  host: string;
  production: boolean;
  /** Sandbox without persistence. Must be asked for explicitly. */
  ephemeral: boolean;
  devCommands: boolean;
  /** Dev only: added round-trip time, half each way. */
  simLatencyMs: number;
  /** Dev only: random extra delay per direction, 0..n ms. Order is preserved. */
  simJitterMs: number;
  /** Built client to serve, or null (Vite serves it in dev). */
  staticDir: string | null;
}

/** A configuration the server refuses to run with. */
export class ConfigError extends Error {}

function int(env: NodeJS.ProcessEnv, name: string, fallback: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isInteger(v) || v < 0 || v > max) throw new ConfigError(`${name} must be an integer between 0 and ${max}, got "${raw}"`);
  return v;
}

function flag(env: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean {
  const raw = env[name]?.toLowerCase();
  if (raw === undefined || raw === '') return fallback;
  if (['1', 'true', 'on', 'yes'].includes(raw)) return true;
  if (['0', 'false', 'off', 'no'].includes(raw)) return false;
  throw new ConfigError(`${name} must be on or off, got "${raw}"`);
}

export function loadConfig(env: NodeJS.ProcessEnv, argv: readonly string[]): ServerConfig {
  const production = env.NODE_ENV === 'production';
  const config: ServerConfig = {
    port: int(env, 'PORT', 8787, 65535),
    // Dev listens on this machine only: dev commands and a password-less sandbox are not for the LAN.
    host: env.HOST || (production ? '0.0.0.0' : '127.0.0.1'),
    production,
    ephemeral: argv.includes('--ephemeral'),
    devCommands: flag(env, 'DEV_COMMANDS', !production),
    simLatencyMs: int(env, 'SIM_LATENCY_MS', 0, 5000),
    simJitterMs: int(env, 'SIM_JITTER_MS', 0, 2000),
    staticDir: production ? fileURLToPath(new URL('../../client/dist', import.meta.url)) : null,
  };
  assertRunnable(config);
  return config;
}

/** Fail closed: also called by startServer, so no in-process caller can skip these rules. */
export function assertRunnable(c: Pick<ServerConfig, 'production' | 'ephemeral' | 'simLatencyMs' | 'simJitterMs'>): void {
  if (c.production && c.ephemeral) throw new ConfigError('--ephemeral is refused when NODE_ENV=production: nothing would be saved.');
  if (c.production && (c.simLatencyMs > 0 || c.simJitterMs > 0)) throw new ConfigError('SIM_LATENCY_MS and SIM_JITTER_MS are for development only.');
  if (!c.ephemeral) throw new ConfigError('database not implemented until M3. Run with --ephemeral for the combat sandbox (nothing is saved).');
}
