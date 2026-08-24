// @vitest-environment jsdom
import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import ComparisonTool, { ComparisonProperty } from './ComparisonTool';

function mockProperty(overrides: Partial<ComparisonProperty> = {}): ComparisonProperty {
  return {
    id: overrides.id ?? 'listing-1',
    title: overrides.title ?? 'Property A',
    location: overrides.location ?? 'New York',
    price: overrides.price ?? 500000,
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    image: overrides.image ?? '/img.jpg',
  };
}

const properties = [
  mockProperty({ id: 'listing-1', title: 'Property A' }),
  mockProperty({ id: 'listing-2', title: 'Property B' }),
  mockProperty({ id: 'listing-3', title: 'Property C' }),
  mockProperty({ id: 'listing-4', title: 'Property D' }),
  mockProperty({ id: 'listing-5', title: 'Property E' }),
];

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();

  const mockFetch = vi.fn().mockImplementation((url: string) => {
    if (url === '/api/admin/property-comparison') {
      return Promise.resolve({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: 'Unauthorized' }),
      });
    }
    return Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve({}),
    });
  });

  vi.stubGlobal('fetch', mockFetch);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('ComparisonTool', () => {
  test('renders loading state initially', async () => {
    render(<ComparisonTool properties={properties} />);
    await waitFor(() => {
      expect(screen.queryByText('Failed to load comparison data')).toBeNull();
    });
    expect(screen.getByRole('combobox', { name: /select property/i })).toBeTruthy();
  });

  test('renders empty state when no properties', async () => {
    render(<ComparisonTool properties={[]} />);
    await waitFor(() => {
      expect(screen.getByText('No properties to compare')).toBeTruthy();
    });
  });

  test('loads persisted state from localStorage for unauthenticated user', async () => {
    const saved = [mockProperty({ id: 'listing-1', title: 'Property A' }), mockProperty({ id: 'listing-2', title: 'Property B' })];
    localStorage.setItem('comparisonProperties', JSON.stringify(saved));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      const cards = screen.getAllByText('Property A');
      expect(cards.length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Property B').length).toBeGreaterThanOrEqual(1);
    });
  });

  test('ignores invalid localStorage data', async () => {
    localStorage.setItem('comparisonProperties', 'not-json');
    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.queryByText('Property A')).toBeNull();
    });
  });

  test('adds property via select', async () => {
    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /select property/i })).toBeTruthy();
    });

    const select = screen.getByRole('combobox', { name: /select property/i });
    fireEvent.change(select, { target: { value: 'listing-1' } });

    await waitFor(() => {
      expect(screen.getByText('Property A')).toBeTruthy();
    });
  });

  test('does not add duplicate properties', async () => {
    localStorage.setItem('comparisonProperties', JSON.stringify([mockProperty({ id: 'listing-1' })]));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByText('Property A')).toBeTruthy();
    });

    const select = screen.getByRole('combobox', { name: /select property/i }) as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).not.toContain('listing-1');
    expect(options).toContain('listing-2');
  });

  test('does not exceed maximum comparison limit', async () => {
    const manyProperties = Array.from({ length: 10 }).map((_, i) => mockProperty({ id: `listing-${i}`, title: `Property ${i}` }));
    render(<ComparisonTool properties={manyProperties} />);

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /select property/i })).toBeTruthy();
    });

    for (let i = 0; i < 4; i++) {
      const select = screen.getByRole('combobox', { name: /select property/i });
      fireEvent.change(select, { target: { value: `listing-${i}` } });
    }

    await waitFor(() => {
      const addColumn = screen.queryByText('Add Property');
      expect(addColumn).toBeNull();
    });
  });

  test('removes property', async () => {
    localStorage.setItem('comparisonProperties', JSON.stringify([mockProperty({ id: 'listing-1' })]));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /remove property a/i })).toBeTruthy();
    });

    const removeButton = screen.getByRole('button', { name: /remove property a/i });
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /remove property a/i })).toBeNull();
    });
  });

  test('persists removal to localStorage', async () => {
    localStorage.setItem('comparisonProperties', JSON.stringify([mockProperty({ id: 'listing-1' })]));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /remove property a/i })).toBeTruthy();
    });

    const removeButton = screen.getByRole('button', { name: /remove property a/i });
    fireEvent.click(removeButton);

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('comparisonProperties') ?? '[]');
      expect(stored.some((p: { id: string }) => p.id === 'listing-1')).toBe(false);
    });
  });

  test('persists addition to localStorage', async () => {
    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: /select property/i })).toBeTruthy();
    });

    const select = screen.getByRole('combobox', { name: /select property/i });
    fireEvent.change(select, { target: { value: 'listing-1' } });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem('comparisonProperties') ?? '[]');
      expect(stored.some((p: { id: string }) => p.id === 'listing-1')).toBe(true);
    });
  });

  test('filters available properties to exclude selected', async () => {
    localStorage.setItem('comparisonProperties', JSON.stringify([mockProperty({ id: 'listing-1' })]));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByText('Property A')).toBeTruthy();
    });

    const select = screen.getByRole('combobox', { name: /select property/i }) as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.value);
    expect(options).not.toContain('listing-1');
    expect(options).toContain('listing-2');
  });
});

describe('ComparisonTool authenticated sync', () => {
  test('syncs with API when authenticated', async () => {
    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/admin/property-comparison') {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ properties: [] }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      });
    });

    vi.stubGlobal('fetch', mockFetch);

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/admin/property-comparison');
    });

    vi.unstubAllGlobals();
  });

  test('falls back to localStorage on 401', async () => {
    localStorage.setItem('comparisonProperties', JSON.stringify([mockProperty({ id: 'listing-1' })]));

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByText('Property A')).toBeTruthy();
    });
  });

  test('shows error state when API fails', async () => {
    const mockFetch = vi.fn().mockImplementation((url: string) => {
      if (url === '/api/admin/property-comparison') {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: () => Promise.resolve({ error: 'Server error' }),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({}),
      });
    });

    vi.stubGlobal('fetch', mockFetch);

    render(<ComparisonTool properties={properties} />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load comparison data')).toBeTruthy();
    });

    vi.unstubAllGlobals();
  });
});
