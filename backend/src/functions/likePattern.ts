export const LIKE_ESCAPE = '!';

/** Escapes LIKE wildcards so the search text is matched literally. Backslash is literal because '!' is the escape character. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[!%_]/g, (char) => `${LIKE_ESCAPE}${char}`);
}
