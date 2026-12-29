import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { App } from '@/app';

it('shows the app name as the main heading', () => {
  render(<App />);

  const heading = screen.getByRole('heading', { level: 1 });
  expect(heading.textContent).toBe('Pfennigfuchser');
});
