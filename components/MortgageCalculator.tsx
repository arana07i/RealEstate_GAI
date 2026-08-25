'use client';

import { useState, useMemo } from 'react';
import { formatPrice } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/Card';

interface MortgageCalculatorProps {
  price?: number;
  className?: string;
}

export function MortgageCalculator({ price = 0, className = '' }: MortgageCalculatorProps) {
  const [propertyPrice, setPropertyPrice] = useState(price || 10000000);
  const [downPayment, setDownPayment] = useState(20);
  const [interestRate, setInterestRate] = useState(8.5);
  const [tenure, setTenure] = useState(20);

  const calculations = useMemo(() => {
    const principal = propertyPrice * (1 - downPayment / 100);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenure * 12;

    if (monthlyRate === 0) return { monthlyPayment: Math.round(principal / months), totalPayment: principal, totalInterest: 0 };

    const monthlyPayment = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
    const totalPayment = monthlyPayment * months;
    const totalInterest = totalPayment - principal;

    return {
      monthlyPayment: Math.round(monthlyPayment),
      totalPayment: Math.round(totalPayment),
      totalInterest: Math.round(totalInterest),
    };
  }, [propertyPrice, downPayment, interestRate, tenure]);

  return (
    <div className={`mt-12 ${className}`}>
      <h2 className="text-xl font-semibold text-text-primary mb-5">Mortgage Calculator</h2>
      <Card variant="premium" className="p-6">
        <CardContent className="p-0">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="propertyPrice" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Property Price
              </label>
              <input
                type="number"
                id="propertyPrice"
                value={propertyPrice}
                onChange={(e) => setPropertyPrice(Number(e.target.value))}
                min="0"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="downPayment" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Down Payment (%)
              </label>
              <input
                type="number"
                id="downPayment"
                value={downPayment}
                onChange={(e) => setDownPayment(Number(e.target.value))}
                min="0"
                max="100"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="interestRate" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Interest Rate (%)
              </label>
              <input
                type="number"
                id="interestRate"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                min="0"
                max="20"
                step="0.1"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="tenure" className="block text-xs font-semibold uppercase tracking-wider text-text-secondary mb-2">
                Tenure (years)
              </label>
              <input
                type="number"
                id="tenure"
                value={tenure}
                onChange={(e) => setTenure(Number(e.target.value))}
                min="1"
                max="30"
                className="input w-full rounded-xl bg-surface-elevated border border-border-default px-3.5 py-2.5 text-sm text-text-primary focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 grid gap-4 rounded-xl border border-accent/20 bg-accent/5 p-5 sm:grid-cols-3">
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Monthly Payment</p>
              <p className="text-xl font-extrabold text-accent">{formatPrice(calculations.monthlyPayment)}/mo</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Total Interest</p>
              <p className="text-xl font-extrabold text-text-primary">{formatPrice(calculations.totalInterest)}</p>
            </div>
            <div className="text-center p-3 rounded-lg bg-surface-card/60">
              <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary mb-1">Total Payment</p>
              <p className="text-xl font-extrabold text-text-primary">{formatPrice(calculations.totalPayment)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}