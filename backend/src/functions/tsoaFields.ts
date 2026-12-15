import type { ApiFieldErrorsDto } from '../dto/ApiErrorDto';
import { ERROR_MESSAGES } from '../errors/ErrorMessages';

const FIELD_MESSAGES: Record<keyof ApiFieldErrorsDto, string> = {
  // Generated validation only fails a title that is missing or not a string.
  title: ERROR_MESSAGES.fields.titleRequired,
  description: ERROR_MESSAGES.fields.descriptionType,
  status: ERROR_MESSAGES.fields.status,
  search: ERROR_MESSAGES.fields.search,
  page: ERROR_MESSAGES.fields.page,
  id: ERROR_MESSAGES.fields.id,
};

function isKnownField(name: string): name is keyof ApiFieldErrorsDto {
  return Object.prototype.hasOwnProperty.call(FIELD_MESSAGES, name);
}

/**
 * Turns tsoa paths such as "body.title" or "query.page" into public field names and replaces
 * generated English text with fixed Hebrew messages. Unknown paths and excess-property errors are
 * dropped, so a rejected extra field never looks like a problem with a real input.
 */
export function normalizeTsoaFields(fields: Record<string, { message?: unknown } | undefined>): ApiFieldErrorsDto {
  const result: ApiFieldErrorsDto = {};
  for (const [path, detail] of Object.entries(fields)) {
    if (typeof detail?.message === 'string' && detail.message.includes('excess property')) continue;
    const segments = path.split('.');
    if (segments.length > 2) continue;
    const name = segments[segments.length - 1] ?? '';
    if (isKnownField(name)) {
      result[name] = FIELD_MESSAGES[name];
    }
  }
  return result;
}
