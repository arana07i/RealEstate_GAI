'use client';

import { useState, useMemo } from 'react';
import { formatPrice } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';

interface EmiCalculatorProps {
  price?: number;
  className?: string;
}

export function EmiCalculator({ price, className = '' }: EmiCalculatorProps) {
  const [principal, setPrincipal] = useState(price || 5000000);
  const [rate, setRate] = useState(8.5);
  const [years, setYears] = useState(20);

  const emi = useMemo(() => {
    const monthlyRate = rate / 12 / 100;
    const months = years * 12;

    if (monthlyRate === 0) return Math.round(principal / months);

    const payment = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
    return Math.round(payment);
  }, [principal, rate, years]);

  const totalPayment = emi * years * 12;
  const totalInterest = totalPayment - principal;

  return (
    <div className={`mt-12 ${className}`}>
      <h2 className="text-xl font-semibold text-text-primary mb-5">EMI Calculator</h2>
      <Card variant="premium" className="p-6">
        <CardContent className="p-0">
          <div className="grid gap-5 md:grid-cols-3">
            <div>
              <label htmlFor="principal" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Principal Amount
              </label>
              <input
                type="number"
                id="principal"
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                min="0"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rate" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Interest Rate (% p.a.)
              </label>
              <input
                type="number"
                id="rate"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                min="0"
                max="20"
                step="0.1"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="years" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Loan Tenure (years)
              </label>
              <input
                type="number"
                id="years"
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                min="1"
                max="30"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-xl border border-success/20 bg-success/5 p-5 md:grid-cols-3">
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Monthly EMI</p>
              <p className="text-xl font-extrabold text-success">{formatPrice(emi)}/mo</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Total Interest</p>
              <p className="text-xl font-extrabold text-text-primary">{formatPrice(totalInterest)}</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Total Payment</p>
              <p className="text-xl font-extrabold text-text-primary">{formatPrice(totalPayment)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}