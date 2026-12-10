import { ROOM_CODE_ALPHABET } from '@last-card/shared';
import { describe, expect, it } from 'vitest';
import { generateRoomCode, normalizeRoomCode } from '../src/rooms/codes';

describe('room codes', () => {
  it('are 6 letters from the safe alphabet', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateRoomCode();
      expect(code).toMatch(/^[A-Z]{6}$/);
      for (const ch of code) expect(ROOM_CODE_ALPHABET).toContain(ch);
    }
  });

  it('normalizes user input', () => {
    expect(normalizeRoomCode(' kxq trm ')).toBe('KXQTRM');
    expect(normalizeRoomCode('ABC')).toBeNull();
    expect(normalizeRoomCode('ABCDE1')).toBeNull();
    expect(normalizeRoomCode('ABCDEO')).toBeNull(); // O is not used
  });
});
