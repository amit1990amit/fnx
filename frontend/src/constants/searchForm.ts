/* Mirrors the search limit in backend/src/validation/TicketValidation.ts. The server re-checks it. */
import { TEXTS } from '../lang/heb';

export const SEARCH_MAX_LENGTH = 200;

export const SEARCH_MESSAGES = {
  tooLong: TEXTS.search.tooLong,
} as const;
