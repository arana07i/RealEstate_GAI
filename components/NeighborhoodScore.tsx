'use client';

import { EmptyState } from './EmptyState';

interface NeighborhoodScoreProps {
  score?: number | null;
}

export function NeighborhoodScore({ score }: NeighborhoodScoreProps) {
  if (score == null) {
    return <EmptyState icon="map" title="Neighborhood score unavailable" description="A verified neighborhood score has not been provided for this property." />;
  }

  const overallScore = score;

  return (
    <div className="mt-12">
      <h2 className="text-xl font-semibold text-text-primary mb-5">Neighborhood Score</h2>
      <div className="rounded-2xl border border-border-default/60 bg-surface-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-6">
          <div className="relative h-28 w-28 flex-shrink-0">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="var(--color-border-default)"
                strokeWidth="3.5"
                opacity="0.5"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="3.5"
                strokeDasharray={`${overallScore}, 100`}
                strokeLinecap="round"
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-text-primary">{overallScore}</span>
              <span className="text-[10px] font-semibold text-text-tertiary">/100</span>
            </div>
          </div>

          <div className="flex-1 min-w-[200px]">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-accent mb-1">Livability Index</span>
            <p className="text-sm text-text-secondary leading-relaxed">
              Verified score calculated across transit accessibility, green spaces, noise index, and neighborhood amenities.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
