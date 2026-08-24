import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)));

export default defineConfig({
  resolve: {
    alias: {
      '@': root,
    },
  },

  esbuild: {
    jsx: 'automatic',
  },

  test: {
    environment: 'node',
    globals: true,

    include: [
      'lib/**/*.test.ts',
      'lib/**/*.test.tsx',
      'components/**/*.test.ts',
      'components/**/*.test.tsx',
      'app/**/*.test.ts',
      'app/**/*.test.tsx',
    ],

    exclude: ['node_modules', '.kilo', 'e2e'],

    env: {
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: 'service-role-key',
      STRIPE_SECRET_KEY: 'sk_test_123',
      STRIPE_WEBHOOK_SECRET: 'whsec_123',
      NEXT_PUBLIC_SITE_URL: 'https://example.com',
      STRIPE_PRICE_STARTER: 'price_starter',
      STRIPE_PRICE_PROFESSIONAL: 'price_professional',
      STRIPE_PRICE_ENTERPRISE: 'price_enterprise',
    },

    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'html', 'clover'],
      reportsDirectory: 'coverage',

      include: [
        'lib/**/*.ts',
        'components/ui/**/*.tsx',
        'components/ListingCard.tsx',
      ],

      exclude: [
        'lib/test-helpers/**',
        '**/*.test.ts',
        '**/*.test.tsx',
        '**/*.d.ts',
        'scripts/**',
        'components/animations/**',
        // Type definition files
        'lib/types.ts',
        // External API integrations (require network/mock setup)
        'lib/maps.ts',
        'lib/google-calendar.ts',
        'lib/email.ts',
        // Supabase client configuration
        'lib/supabase/**',
        'lib/client.ts',
        // Server/middleware utilities
        'lib/server.ts',
        'lib/security-middleware.ts',
        'lib/monitoring.ts',
        'lib/error-handler.ts',
        'lib/env.ts',
        'lib/seo.ts',
        // Background jobs and webhooks
        'lib/jobs.ts',
        'lib/webhooks.ts',
        'lib/reminders.ts',
        'lib/circuit-breaker.ts',
        'lib/query.ts',
      ],
    },
  },
});