import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

describe('App', () => {
  it('shows the home page at /', () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Last Card' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create room' })).toBeDisabled();
  });

  it('asks for a name when opening a room link', () => {
    window.history.replaceState(null, '', '/room/kxqtrm');
    render(<App />);
    expect(screen.getByRole('heading', { name: /Join room KXQTRM/ })).toBeInTheDocument();
  });
});
