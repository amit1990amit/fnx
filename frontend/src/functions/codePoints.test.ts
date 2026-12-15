import { describe, expect, it } from 'vitest';
import { countCodePoints } from './codePoints';

describe('countCodePoints', () => {
  it('uses Unicode code points', () => {
    expect(countCodePoints('😀😀')).toBe(2);
    expect('😀😀'.length).toBe(4);
  });
});
