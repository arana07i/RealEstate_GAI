// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Badge } from './Badge';

describe('Badge component', () => {
  test('renders its children', () => {
    render(<Badge>Featured</Badge>);
    expect(screen.getByText('Featured')).toBeDefined();
  });

  test('applies the requested variant class', () => {
    const { container } = render(<Badge variant="success">OK</Badge>);
    expect((container.firstChild as HTMLElement).className).toContain('text-success');
  });

  test('applies the requested size class', () => {
    const { container } = render(<Badge size="lg">Big</Badge>);
    expect((container.firstChild as HTMLElement).className).toContain('text-sm');
  });

  test('renders a leading dot when requested', () => {
    const { container } = render(<Badge dot>Live</Badge>);
    expect((container.firstChild as HTMLElement).className).toContain('pl-1.5');
  });

  test('forwards extra props to the underlying element', () => {
    const { container } = render(<Badge data-testid="b">x</Badge>);
    expect((container.firstChild as HTMLElement).getAttribute('data-testid')).toBe('b');
  });
});
