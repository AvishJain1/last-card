import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HowToPlay } from '../src/components/HowToPlay';
import { isTutorialOpen, openTutorial } from '../src/lib/tutorial';

describe('HowToPlay', () => {
  it('steps through the guide, including the no-stacking rule, and remembers it was seen', async () => {
    openTutorial();
    render(<HowToPlay />);
    expect(screen.getByRole('dialog', { name: 'Empty your hand first' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();

    // Walk forward to the stacking step.
    for (let i = 0; i < 5; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    }
    expect(
      await screen.findByRole('heading', { name: 'No stacking: one card per turn' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Can I put my \+2 on a \+2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close how to play' }));
    expect(isTutorialOpen()).toBe(false);
    expect(localStorage.getItem('last-card:tutorial-seen')).toBe('yes');
  });
});
