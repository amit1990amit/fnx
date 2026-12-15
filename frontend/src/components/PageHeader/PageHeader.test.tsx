import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from './PageHeader';

describe('PageHeader', () => {
  it('shows the page heading', () => {
    render(<PageHeader />);
    expect(screen.getByRole('heading', { level: 1, name: 'פניות שירות' })).toBeInTheDocument();
  });
});
