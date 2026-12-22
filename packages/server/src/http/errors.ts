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
  too_large: 413,
  rate_limited: 429,
  internal: 500,
  unavailable: 503,
} as const;
export type ApiErrorCode = keyof typeof STATUS;

/** An answer, not a malfunction: thrown by services and turned into a response by the router. */
export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly retryAfterS: number | null;
  constructor(code: ApiErrorCode, message: string, retryAfterS: number | null = null) {
    super(message);
    this.code = code;
    this.retryAfterS = retryAfterS;
  }
  get status(): number { return STATUS[this.code]; }
}

export const UNAVAILABLE = 'The server cannot reach its database right now. Please try again in a moment.';
