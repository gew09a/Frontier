import { apiPath } from '../worlds.ts';
import { CLASS_IDS, type ClassId, type FeedbackRequest, type FrameReport, type ZoneId } from '@frontier/shared';

/** HTTP side of the game: accounts and characters. Everything in the world itself goes over the socket. */
export interface ServerInfo { ephemeral: boolean; dev: boolean; /** Where new characters begin. */ startZone: ZoneId; /** It wants to be told how smoothly we run; see debug/frameLog.ts. */ frames?: boolean; /** The worlds that can be reached through this server. */ worlds?: string[]; /** The front that moves is on there. */ front?: boolean; /** The art team's land, and our own bodies in spite of theirs (game/said.ts). */ land?: boolean; old?: boolean }
export interface Account { id: string; username: string }
export interface Character { id: string; name: string; classId: ClassId; level: number; zone: ZoneId; createdAt: string; lastPlayedAt: string | null; /** Slot → look. */ gear: Readonly<Record<string, string>> }
export interface Roster { characters: Character[]; max: number }
export interface SignedIn { token: string; account: Account }

export type ApiErrorCode =
  | 'invalid' | 'bad_credentials' | 'username_taken' | 'name_taken' | 'weak_password' | 'too_many_characters'
  | 'unauthorized' | 'not_found' | 'rate_limited' | 'unavailable' | 'renewing';
const CODES: ReadonlySet<string> = new Set<ApiErrorCode>([
  'invalid', 'bad_credentials', 'username_taken', 'name_taken', 'weak_password', 'too_many_characters', 'unauthorized', 'not_found', 'rate_limited', 'unavailable', 'renewing',
]);

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) { super(message); this.name = 'ApiError'; this.code = code; }
}

export interface AccountApi {
  config(): Promise<ServerInfo>;
  register(username: string, password: string): Promise<SignedIn>;
  login(username: string, password: string): Promise<SignedIn>;
  logout(token: string): Promise<void>;
  characters(token: string): Promise<Roster>;
  create(token: string, name: string, classId: ClassId): Promise<Character>;
  remove(token: string, id: string, confirmName: string): Promise<void>;
  frames(report: FrameReport): Promise<void>;
  feedback(token: string, words: FeedbackRequest): Promise<void>;
}

/** Long enough for a slow password hash, short enough that nobody wonders whether the button worked. */
const TIMEOUT_MS = 12_000;

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const FROM_STATUS: Readonly<Record<number, ApiErrorCode>> = { 400: 'invalid', 401: 'unauthorized', 404: 'not_found', 409: 'invalid', 422: 'invalid', 429: 'rate_limited' };

/**
 * Same origin on purpose, like the socket. Anything that is not a proper answer (no connection,
 * a proxy's error page, a timeout) is one thing to the player: the server is unavailable.
 */
export function createAccountApi(send: Fetch = (url, init) => fetch(url, init)): AccountApi {
  const call = async <T>(method: string, path: string, token: string | null, body?: unknown): Promise<T> => {
    const headers: Record<string, string> = {};
    if (token) headers.authorization = `Bearer ${token}`;
    if (body !== undefined) headers['content-type'] = 'application/json';
    let res: Response;
    try {
      res = await send(apiPath(path), { method, headers, signal: AbortSignal.timeout(TIMEOUT_MS), ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    } catch (err) {
      throw new ApiError('unavailable', err instanceof Error ? err.message : 'no answer');
    }
    if (res.status === 204) return undefined as T;
    const data: unknown = await res.json().catch(() => null);
    if (res.ok && data !== null) return data as T;
    const e = (data as { error?: { code?: unknown; message?: unknown } } | null)?.error;
    const code = typeof e?.code === 'string' && CODES.has(e.code) ? (e.code as ApiErrorCode) : FROM_STATUS[res.status] ?? 'unavailable';
    throw new ApiError(code, typeof e?.message === 'string' ? e.message : '');
  };

  return {
    config: () => call('GET', '/api/config', null),
    register: (username, password) => call('POST', '/api/auth/register', null, { username, password }),
    login: (username, password) => call('POST', '/api/auth/login', null, { username, password }),
    logout: (token) => call('POST', '/api/auth/logout', token),
    async characters(token) {
      const r = await call<Roster>('GET', '/api/characters', token);
      // A class this build does not know cannot be drawn or played; leave it out rather than crash.
      return { max: r.max, characters: r.characters.filter((c) => CLASS_IDS.includes(c.classId)) };
    },
    create: async (token, name, classId) => (await call<{ character: Character }>('POST', '/api/characters', token, { name, classId })).character,
    remove: (token, id, confirmName) => call('DELETE', `/api/characters/${encodeURIComponent(id)}`, token, { confirmName }),
    frames: (report) => call('POST', '/api/frames', null, report),
    feedback: (token, words) => call('POST', '/api/feedback', token, words),
  };
}
