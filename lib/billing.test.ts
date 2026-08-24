import { describe, expect, test, vi, beforeEach } from 'vitest';
import { createSupabaseMock, type SupabaseMockResponse } from './test-helpers/mock-supabase';

const stripeMocks = vi.hoisted(() => ({
  customers: { create: vi.fn() },
  checkout: { sessions: { create: vi.fn() } },
}));

vi.mock('stripe', () => ({
  default: class Stripe {
    customers = stripeMocks.customers;
    checkout = stripeMocks.checkout;
    constructor(_key: string, _opts: unknown) {}
  },
}));

vi.mock('@/lib/supabase/server');
vi.mock('@/lib/supabase/admin');

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  BillingConfigurationError,
  getBillingConfiguration,
  PRICING_TIERS,
  createCheckoutSession,
  handleStripeWebhook,
} from './billing';

describe('billing logic', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getBillingConfiguration', () => {
    test('reports configured when all env vars present', () => {
      const result = getBillingConfiguration();
      expect(result.configured).toBe(true);
      expect(result.missing).toEqual([]);
    });

    test('reports missing keys', () => {
      const original = process.env.STRIPE_WEBHOOK_SECRET;
      delete process.env.STRIPE_WEBHOOK_SECRET;
      try {
        const result = getBillingConfiguration();
        expect(result.configured).toBe(false);
        expect(result.missing).toContain('STRIPE_WEBHOOK_SECRET');
      } finally {
        process.env.STRIPE_WEBHOOK_SECRET = original;
      }
    });
  });

  describe('PRICING_TIERS', () => {
    test('defines three tiers with listing caps', () => {
      expect(Object.keys(PRICING_TIERS).sort()).toEqual(['enterprise', 'professional', 'starter']);
      expect(PRICING_TIERS.starter.maxListings).toBe(50);
      expect(PRICING_TIERS.enterprise.maxListings).toBe(-1);
    });
  });

  describe('createCheckoutSession', () => {
    test('creates a customer and returns the checkout url', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [
            { data: { email: 'agency@example.com', stripe_customer_id: null }, error: null },
            { data: null, error: null },
          ],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);
      stripeMocks.customers.create.mockResolvedValue({ id: 'cus_123' });
      stripeMocks.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.example.com/session' });

      const url = await createCheckoutSession('agency-1', 'starter');

      expect(url).toBe('https://checkout.example.com/session');
      expect(stripeMocks.customers.create).toHaveBeenCalledOnce();
      expect(stripeMocks.checkout.sessions.create).toHaveBeenCalledOnce();
    });

    test('reuses an existing stripe customer', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [{ data: { email: 'agency@example.com', stripe_customer_id: 'cus_existing' }, error: null }],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);
      stripeMocks.checkout.sessions.create.mockResolvedValue({ url: 'https://checkout.example.com/session' });

      const url = await createCheckoutSession('agency-1', 'professional');

      expect(url).toBe('https://checkout.example.com/session');
      expect(stripeMocks.customers.create).not.toHaveBeenCalled();
    });

    test('throws when Stripe is not configured', async () => {
      const original = process.env.STRIPE_SECRET_KEY;
      delete process.env.STRIPE_SECRET_KEY;
      try {
        await expect(createCheckoutSession('agency-1', 'starter')).rejects.toBeInstanceOf(BillingConfigurationError);
      } finally {
        process.env.STRIPE_SECRET_KEY = original;
      }
    });

    test('throws when the price id is not configured for a tier', async () => {
      const original = PRICING_TIERS.starter.priceId;
      (PRICING_TIERS.starter as { priceId: string }).priceId = '';
      try {
        await expect(createCheckoutSession('agency-1', 'starter')).rejects.toThrow(/not configured for starter/);
      } finally {
        (PRICING_TIERS.starter as { priceId: string }).priceId = original;
      }
    });

    test('throws when the agency is not found', async () => {
      const mock = createSupabaseMock({
        responses: { agencies: [{ data: null, error: { message: 'No rows' } }] },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);

      await expect(createCheckoutSession('agency-1', 'starter')).rejects.toThrow('Agency not found');
    });

    test('throws when saving the customer fails', async () => {
      const mock = createSupabaseMock({
        responses: {
          agencies: [
            { data: { email: 'agency@example.com', stripe_customer_id: null }, error: null },
            { data: null, error: { message: 'update failed' } },
          ],
        },
      });
      vi.mocked(createClient).mockResolvedValue(mock as never);
      stripeMocks.customers.create.mockResolvedValue({ id: 'cus_123' });

      await expect(createCheckoutSession('agency-1', 'starter')).rejects.toThrow('Failed to save Stripe customer');
    });
  });

  describe('handleStripeWebhook', () => {
    function adminMock(responses: Record<string, SupabaseMockResponse[]>) {
      const mock = createSupabaseMock({ responses });
      vi.mocked(createAdminClient).mockReturnValue(mock as never);
      return mock;
    }

    test('throws without an admin client', async () => {
      vi.mocked(createAdminClient).mockReturnValue(null as never);
      await expect(
        handleStripeWebhook({ type: 'customer.subscription.created', data: { object: {} } } as never)
      ).rejects.toBeInstanceOf(BillingConfigurationError);
    });

    test('handles subscription created for a known customer', async () => {
      adminMock({
        agencies: [{ data: { id: 'agency-1' }, error: null }],
        subscriptions: [{ data: null, error: null }],
      });
      const event = {
        id: 'evt_1',
        type: 'customer.subscription.created',
        data: {
          object: {
            customer: 'cus_1',
            status: 'active',
            id: 'sub_1',
            items: { data: [{ price: { id: 'price_starter' } }] },
            current_period_start: 1700000000,
            current_period_end: 1702684800,
            cancel_at_period_end: false,
          },
        },
      } as never;

      await expect(handleStripeWebhook(event)).resolves.toBeUndefined();
    });

    test('tolerates subscription events for an unknown customer', async () => {
      adminMock({ agencies: [{ data: null, error: { message: 'No rows' } }] });
      const event = {
        id: 'evt_2',
        type: 'customer.subscription.created',
        data: { object: { customer: 'cus_unknown', id: 'sub_2', items: { data: [] } } },
      } as never;

      await expect(handleStripeWebhook(event)).resolves.toBeUndefined();
    });

    test('handles subscription deleted', async () => {
      adminMock({
        subscriptions: [{ data: null, error: null }],
        agencies: [{ data: null, error: null }],
      });
      const event = {
        type: 'customer.subscription.deleted',
        data: { object: { customer: 'cus_1', id: 'sub_1' } },
      } as never;

      await expect(handleStripeWebhook(event)).resolves.toBeUndefined();
    });

    test('handles invoice paid for a known customer', async () => {
      adminMock({
        agencies: [{ data: { id: 'agency-1' }, error: null }],
        subscriptions: [{ data: { id: 'sub_db_1' }, error: null }],
        invoices: [{ data: null, error: null }],
      });
      const event = {
        id: 'evt_3',
        type: 'invoice.paid',
        data: {
          object: {
            id: 'in_1',
            customer: 'cus_1',
            subscription: 'sub_1',
            status: 'paid',
            amount_paid: 2900,
            currency: 'usd',
            number: 'INV-1',
            lines: { data: [{ description: 'Subscription', amount: 2900, quantity: 1 }] },
          },
        },
      } as never;

      await expect(handleStripeWebhook(event)).resolves.toBeUndefined();
    });

    test('ignores invoices without a customer', async () => {
      adminMock({});
      const event = {
        type: 'invoice.paid',
        data: { object: { id: 'in_2', customer: null, lines: { data: [] } } },
      } as never;

      await expect(handleStripeWebhook(event)).resolves.toBeUndefined();
    });
  });
});
