import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { clearSession, loadSession, saveSession } from '../src/session';

const seat = { code: 'KXQTRM', playerId: 'p1', sessionToken: 'secret-token-1234567890' };

afterEach(() => {
  clearSession();
  vi.restoreAllMocks();
});

describe('saved session', () => {
  it('saves, loads and clears the seat for this tab', () => {
    expect(loadSession()).toBeNull();
    saveSession(seat);
    expect(loadSession()).toEqual(seat);
    clearSession();
    expect(loadSession()).toBeNull();
  });

  it('ignores broken data and blocked storage', () => {
    sessionStorage.setItem('last-card:session', '{"code":1}');
    expect(loadSession()).toBeNull();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(loadSession()).toBeNull();
  });

  it('home page offers to return to a saved room', () => {
    saveSession(seat);
    window.history.replaceState(null, '', '/');
    render(<App />);
    expect(screen.getByText(/You still have a seat in room/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Return to room' })).toBeInTheDocument();
  });

  it('opening a room you have a seat in shows the reconnecting screen, not the join form', () => {
    saveSession(seat);
    window.history.replaceState(null, '', '/room/KXQTRM');
    render(<App />);
    expect(screen.getByText('Getting your seat back…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Join room/ })).not.toBeInTheDocument();
  });
});
