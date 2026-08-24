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
      <h2 className="text-xl font-semibold text-primary">Neighborhood Score</h2>
      <div className="mt-6 rounded-xl bg-card p-6 ring-1 ring-border">
        <div className="flex items-center gap-6">
          <div className="relative h-32 w-32 flex-shrink-0">
            <svg className="h-full w-full" viewBox="0 0 36 36">
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="var(--color-muted)"
                strokeWidth="3"
              />
              <path
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="3"
                strokeDasharray={`${overallScore}, 100`}
                className="transition-all duration-1000"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-bold text-primary">{overallScore}</span>
              <span className="text-xs text-muted-foreground">/100</span>
            </div>
          </div>

          <p className="max-w-sm text-sm text-muted-foreground">Verified neighborhood score based on the property data supplied by the agency.</p>
        </div>
      </div>
    </div>
  );
}
