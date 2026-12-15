/** Unicode code points, so emoji and surrogate pairs count as one character. */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}
