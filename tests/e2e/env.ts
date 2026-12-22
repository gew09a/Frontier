import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Where a test run lives. Every port can be moved, and everything written to disk carries the port
 * in its name, so two runs next to each other (or next to `npm run dev`) never meet.
 */
export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const SERVER_PORT = process.env.E2E_SERVER_PORT ?? '8787';
export const LAG_PORT = process.env.E2E_LAG_PORT ?? '8788';
export const CLIENT_PORT = process.env.E2E_CLIENT_PORT ?? '5173';
/** The specs that need a database start a game of their own. */
export const DB_SERVER_PORT = process.env.E2E_M3_SERVER_PORT ?? '8797';
export const DB_CLIENT_PORT = process.env.E2E_M3_CLIENT_PORT ?? '5177';
/** The bundle all of them serve; built once, before the first test. */
export const DIST = join(ROOT, 'packages/client/node_modules', `.e2e-dist-${CLIENT_PORT}`);
