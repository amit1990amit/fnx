/** Unicode code points: an emoji counts as one character, as on the server. */
export function countCodePoints(value: string): number {
  return Array.from(value).length;
}
