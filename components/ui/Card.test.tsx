// @vitest-environment jsdom
import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardTitle, CardContent } from './Card';

describe('Card component', () => {
  test('renders children', () => {
    render(<Card>Hello</Card>);
    expect(screen.getByText('Hello')).toBeDefined();
  });

  test('applies the default variant class', () => {
    const { container } = render(<Card>Body</Card>);
    expect((container.firstChild as HTMLElement).className).toContain('bg-card');
  });

  test('applies a custom variant class', () => {
    const { container } = render(<Card variant="elevated">Elevated</Card>);
    expect((container.firstChild as HTMLElement).className).toContain('shadow-md');
  });

  test('composes header, title and content', () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Heading</CardTitle>
        </CardHeader>
        <CardContent>Body text</CardContent>
      </Card>
    );
    expect(screen.getByText('Heading')).toBeDefined();
    expect(screen.getByText('Body text')).toBeDefined();
  });
});
