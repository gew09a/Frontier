import { z } from 'zod';
import { dmDirectiveSchema } from '@frontier/shared/dm';

/**
 * Our schema in the dialect of OpenAI's strict mode: every property required, no additional ones,
 * `anyOf` instead of `oneOf`, and only keywords their documentation lists. What gets lost on the
 * way does not matter: every answer goes through dmDirectiveSchema afterwards.
 */
export type JsonSchema = { [key: string]: unknown };

const KEPT = new Set(['type', 'enum', 'description', 'minLength', 'maxLength', 'pattern', 'minimum', 'maximum', 'minItems', 'maxItems']);

export function toStrict(s: JsonSchema): JsonSchema {
  const out: JsonSchema = {};
  for (const [key, value] of Object.entries(s)) if (KEPT.has(key)) out[key] = value;
  if ('const' in s) out.enum = [s.const];
  const choices = (s.oneOf ?? s.anyOf) as JsonSchema[] | undefined;
  if (choices) out.anyOf = choices.map(toStrict);
  if (s.items) out.items = toStrict(s.items as JsonSchema);
  if (s.properties) {
    out.properties = Object.fromEntries(Object.entries(s.properties).map(([key, value]) => [key, toStrict(value as JsonSchema)]));
    out.required = Object.keys(s.properties);
    out.additionalProperties = false;
  }
  return out;
}

export const directiveJsonSchema = (): JsonSchema => toStrict(z.toJSONSchema(dmDirectiveSchema, { reused: 'inline' }));
