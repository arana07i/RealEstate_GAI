/**
 * @vitest-environment jsdom
 */
import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InvestmentAnalysisCard } from './InvestmentAnalysisCard';
import type { Listing } from '@/lib/types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'l1',
    agency_id: 'agency-1',
    title: overrides.title ?? 'Investment Property',
    description: overrides.description ?? 'A property for investment analysis',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['https://example.com/img.jpg'],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    created_by: 'user-1',
    updated_by: 'user-1',
  };
}

describe('InvestmentAnalysisCard', () => {
  test('renders investment analysis title', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText('Investment Analysis')).toBeDefined();
  });

  test('displays investment score', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText('/ 100')).toBeDefined();
  });

  test('shows key metrics section', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText('Key Metrics')).toBeDefined();
  });

  test('shows score breakdown section', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText('Score Breakdown')).toBeDefined();
  });

  test('shows rating badge', () => {
    const listing = makeListing({ price: 300000 });
    render(
      <InvestmentAnalysisCard
        listing={listing}
        assumptions={{ annualRentalIncome: 30000, targetBudget: 400000 }}
      />,
    );

    // Should show some rating text
    const ratingElements = screen.getAllByText(/Investment|Risk|Average/);
    expect(ratingElements.length).toBeGreaterThan(0);
  });

  test('shows positive factors for good investment', () => {
    const listing = makeListing({ price: 300000 });
    render(
      <InvestmentAnalysisCard
        listing={listing}
        assumptions={{ annualRentalIncome: 30000, targetBudget: 400000 }}
      />,
    );

    expect(screen.getByText('Positive Factors')).toBeDefined();
  });

  test('shows risk factors for poor investment', () => {
    const listing = makeListing({ price: 1000000 });
    render(
      <InvestmentAnalysisCard
        listing={listing}
        assumptions={{ annualRentalIncome: 20000, targetBudget: 500000 }}
      />,
    );

    expect(screen.getByText('Risk Factors')).toBeDefined();
  });

  test('displays data sources information', () => {
    const listing = makeListing({ price: 500000, location: 'NYC', bedrooms: 2, area_sqft: 1000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText(/Analysis based on/)).toBeDefined();
  });

  test('shows all score breakdown categories', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    expect(screen.getByText('Rental Yield')).toBeDefined();
    expect(screen.getByText('Cash Flow')).toBeDefined();
    expect(screen.getByText('Affordability')).toBeDefined();
    // Cap Rate appears in both metrics and breakdown sections
    expect(screen.getAllByText('Cap Rate').length).toBeGreaterThan(0);
    expect(screen.getByText('Risk Profile')).toBeDefined();
  });

  test('applies custom className', () => {
    const listing = makeListing({ price: 500000 });
    const { container } = render(
      <InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} className="custom-class" />,
    );

    expect(container.querySelector('.custom-class')).not.toBeNull();
  });

  test('displays description text', () => {
    const listing = makeListing({ price: 500000 });
    render(<InvestmentAnalysisCard listing={listing} assumptions={{ annualRentalIncome: 30000 }} />);

    // Should show some descriptive text
    const descriptionElements = screen.getAllByText(/property|investment|risk/i);
    expect(descriptionElements.length).toBeGreaterThan(0);
  });
});
