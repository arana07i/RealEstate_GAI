'use client';

import { useMemo } from 'react';
import {
  analyzeInvestment,
  getInvestmentRating,
  getScoreBreakdown,
  type InvestmentAnalysis,
  type InvestmentAssumptions,
} from '@/lib/investment-intelligence';
import type { Listing } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { CheckCircle, AlertTriangle, TrendingUp, DollarSign, Percent, Home } from 'lucide-react';

interface InvestmentAnalysisCardProps {
  listing: Listing;
  assumptions?: Partial<InvestmentAssumptions>;
  className?: string;
}

export function InvestmentAnalysisCard({ listing, assumptions = {}, className = '' }: InvestmentAnalysisCardProps) {
  const analysis: InvestmentAnalysis = useMemo(
    () => analyzeInvestment(listing, assumptions),
    [listing, assumptions],
  );

  const rating = useMemo(() => getInvestmentRating(analysis.score), [analysis.score]);
  const breakdown = useMemo(() => getScoreBreakdown(analysis), [analysis]);

  const scoreColorClass = {
    excellent: 'text-success',
    good: 'text-info',
    fair: 'text-warning',
    poor: 'text-error',
    risky: 'text-error',
  }[rating.color];

  const scoreBgClass = {
    excellent: 'bg-success-bg',
    good: 'bg-info-bg',
    fair: 'bg-warning-bg',
    poor: 'bg-error-bg',
    risky: 'bg-error-bg',
  }[rating.color];

  return (
    <Card variant="premium" className={className}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-primary">Investment Analysis</h3>
            <p className="mt-1 text-sm text-muted-foreground">{rating.description}</p>
          </div>
          <div className={`flex flex-col items-center rounded-xl p-3 ${scoreBgClass}`}>
            <span className={`text-3xl font-bold ${scoreColorClass}`}>{analysis.score}</span>
            <span className="text-xs text-muted-foreground">/ {analysis.maxScore}</span>
          </div>
        </div>

        <div className="mt-4">
          <Badge variant={rating.color === 'excellent' ? 'success' : rating.color === 'good' ? 'info' : rating.color === 'fair' ? 'warning' : 'outline'} size="lg">
            {rating.label}
          </Badge>
        </div>

        {analysis.positiveFactors.length > 0 && (
          <div className="mt-6">
            <h4 className="flex items-center gap-2 text-sm font-medium text-success">
              <CheckCircle size={16} />
              Positive Factors
            </h4>
            <ul className="mt-2 space-y-2">
              {analysis.positiveFactors.map((factor, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-success" />
                  <span className="text-text-secondary">
                    <span className="font-medium text-success">{factor.label}:</span> {factor.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {analysis.riskFactors.length > 0 && (
          <div className="mt-4">
            <h4 className="flex items-center gap-2 text-sm font-medium text-error">
              <AlertTriangle size={16} />
              Risk Factors
            </h4>
            <ul className="mt-2 space-y-2">
              {analysis.riskFactors.map((factor, index) => (
                <li key={index} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-error" />
                  <span className="text-text-secondary">
                    <span className="font-medium text-error">{factor.label}:</span> {factor.detail}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6">
          <h4 className="text-sm font-medium text-primary">Key Metrics</h4>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MetricItem
              icon={<Percent size={14} />}
              label="Gross Yield"
              value={`${analysis.metrics.grossRentalYield}%`}
            />
            <MetricItem
              icon={<DollarSign size={14} />}
              label="Annual Cash Flow"
              value={`$${analysis.metrics.annualCashFlow.toLocaleString()}`}
            />
            <MetricItem
              icon={<TrendingUp size={14} />}
              label="Cap Rate"
              value={`${analysis.metrics.capRate}%`}
            />
            <MetricItem
              icon={<DollarSign size={14} />}
              label="Cash-on-Cash"
              value={`${analysis.metrics.cashOnCashReturn}%`}
            />
            <MetricItem
              icon={<Home size={14} />}
              label="Break-even Occ."
              value={`${analysis.metrics.breakEvenOccupancy}%`}
            />
            <MetricItem
              icon={<TrendingUp size={14} />}
              label="Total ROI"
              value={`${analysis.metrics.estimatedROI}%`}
            />
          </div>
        </div>

        <div className="mt-6">
          <h4 className="text-sm font-medium text-primary">Score Breakdown</h4>
          <div className="mt-3 space-y-2">
            {breakdown.map((item) => (
              <div key={item.category} className="flex items-center gap-3">
                <span className="w-24 text-xs text-muted-foreground">{item.category}</span>
                <div className="flex-1">
                  <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(item.points / item.maxPoints) * 100}%` }}
                    />
                  </div>
                </div>
                <span className="w-12 text-right text-xs font-medium text-text-secondary">
                  {item.points}/{item.maxPoints}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-border-default pt-4">
          <p className="text-xs text-muted-foreground">
            Analysis based on: {analysis.dataSources.fromListing.join(', ')} from property data
            {analysis.dataSources.fromAssumptions.length > 0 && `, ${analysis.dataSources.fromAssumptions.join(', ')} from your assumptions`}.
            {analysis.assumptions.annualRentalIncome === 0 && ' Rental income estimated based on property characteristics.'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-hover p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <span className="mt-1 block text-sm font-semibold text-primary">{value}</span>
    </div>
  );
}

export default InvestmentAnalysisCard;
