import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';

describe('App', () => {
  it('shows the game name from the shared package', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Last Card' })).toBeInTheDocument();
    expect(screen.getByText(/2–6 players/)).toBeInTheDocument();
  });
});
