/** The error codes of the HTTP API and of refused joins. The client decides by them, never by the message. */
const STATUS = {
  invalid: 400,
  weak_password: 400,
  bad_credentials: 401,
  unauthorized: 401,
  not_found: 404,
  method_not_allowed: 405,
  username_taken: 409,
  name_taken: 409,
  too_many_characters: 409,
  conflict: 409,
  busy: 409,
  stale: 409,
  not_pending: 409,
  too_large: 413,
  violations: 422,
  rate_limited: 429,
  internal: 500,
  provider_failed: 502,
  unavailable: 503,
  renewing: 503,
} as const;
export type ApiErrorCode = keyof typeof STATUS;

/** An answer, not a malfunction: thrown by services and turned into a response by the router. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly retryAfterS: number | null;
  readonly status: number;
  /** Goes into the answer next to code and message. */
  readonly details: object;
  constructor(code: ApiErrorCode, message: string, retryAfterS: number | null = null, more: { status?: number; details?: object } = {}) {
    super(message);
    this.code = code;
    this.retryAfterS = retryAfterS;
    this.status = more.status ?? STATUS[code];
    this.details = more.details ?? {};
  }
}

export const UNAVAILABLE = 'The server cannot reach its database right now. Please try again in a moment.';
/** Between two servers: the old one has stopped, the new one does not have the world yet. */
export const RENEWING = 'The world is being renewed, back in a moment.';
