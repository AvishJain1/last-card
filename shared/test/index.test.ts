import { describe, expect, it } from 'vitest';
import * as shared from '../src/index';

describe('package entry', () => {
  it('exports the engine API', () => {
    expect(shared.GAME_NAME).toBe('Last Card');
    expect(typeof shared.createGame).toBe('function');
    expect(typeof shared.applyAction).toBe('function');
    expect(typeof shared.toClientView).toBe('function');
  });
});
