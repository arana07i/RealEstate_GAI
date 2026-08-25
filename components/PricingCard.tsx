'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button-variants';
import { Check, Zap, Sparkles } from 'lucide-react';

interface PricingCardProps {
  planKey: string;
  tier: { name: string; price: number; features: readonly string[] };
}

export function PricingCard({ planKey, tier }: PricingCardProps) {
  const isPopular = planKey === 'professional';
  const isEnterprise = planKey === 'enterprise';

  return (
    <div
      className={`relative card-premium p-8 transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between ${
        isPopular
          ? 'border-cyan-500/50 shadow-2xl shadow-cyan-500/10 ring-1 ring-cyan-500/30'
          : isEnterprise
            ? 'border-amber-500/30 hover:border-amber-500/60'
            : 'hover:border-border-hover'
      }`}
    >
      {isPopular && (
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500 to-teal-400 px-4 py-1 text-[10px] font-mono font-extrabold uppercase tracking-widest text-black shadow-lg flex items-center gap-1.5">
          <Zap size={11} className="fill-black" />
          Recommended Matrix
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-extrabold text-text-primary tracking-tight">{tier.name}</h3>
          {isPopular && <Sparkles size={18} className="text-cyan-400" />}
        </div>
        <p className="mt-1 text-xs text-text-secondary font-mono">Full API & Orchestration Suite</p>

        <div className="mt-6 flex items-baseline gap-1.5 pb-6 border-b border-border-default/60">
          <span className="text-4xl sm:text-5xl font-extrabold text-text-primary font-mono tracking-tight">${tier.price}</span>
          <span className="text-xs font-mono text-text-tertiary">/month billing</span>
        </div>

        <ul className="mt-6 space-y-3.5">
          {tier.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3 text-xs sm:text-sm text-text-secondary">
              <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <Check size={12} strokeWidth={3} />
              </div>
              <span className="leading-snug">{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 pt-4">
        <Link
          href="/onboarding"
          className={`${buttonVariants({ variant: isPopular ? 'primary' : 'outline', size: 'lg' })} w-full text-xs font-bold uppercase tracking-wider`}
        >
          {isPopular ? 'Deploy Matrix Plan' : 'Select Plan'}
        </Link>
      </div>
    </div>
  );
}

