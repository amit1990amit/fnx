/* Mirrors the search limit in backend/src/validation/TicketValidation.ts. The server re-checks it. */
import { countCodePoints } from '../functions/codePoints';
import { TEXTS } from '../lang/heb';

export const SEARCH_MAX_LENGTH = 200;

export const SEARCH_MESSAGES = {
  tooLong: TEXTS.search.tooLong,
} as const;

/** Empty and short searches are allowed; only the raw length in code points is limited. */
export function validateSearch(search: string): string | undefined {
  return countCodePoints(search) > SEARCH_MAX_LENGTH ? SEARCH_MESSAGES.tooLong : undefined;
}
