'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';

interface PricingCardProps {
  planKey: string;
  tier: { name: string; price: number; features: readonly string[] };
}

export function PricingCard({ planKey, tier }: PricingCardProps) {
  const isPopular = planKey === 'professional';

  return (
    <div className={`relative card-premium p-8 transition-all duration-300 hover:scale-[1.02] ${isPopular ? 'ring-2 ring-accent' : ''}`}>
      {isPopular && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-accent px-4 py-1 text-xs font-bold uppercase text-primary-dark shadow-lg">
          Most Popular
        </div>
      )}

      <h3 className="text-card font-bold text-text-primary">{tier.name}</h3>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-4xl font-bold text-accent">${tier.price}</span>
        <span className="text-text-secondary">/month</span>
      </div>

      <ul className="mt-6 space-y-3">
        {tier.features.map((feature) => (
          <li key={feature} className="flex items-center gap-3">
            <svg className="h-5 w-5 text-success" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-text-secondary">{feature}</span>
          </li>
        ))}
      </ul>

      <Link
        href="/onboarding"
        className={`${buttonVariants({ variant: isPopular ? 'premium' : 'outline', size: 'lg' })} mt-8 w-full`}
      >
          Start Free Trial
      </Link>
    </div>
  );
}
