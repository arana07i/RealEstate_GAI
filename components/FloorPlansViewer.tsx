'use client';

import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { ImageWithFallback } from './ImageWithFallback';
import { EmptyState } from './EmptyState';

interface FloorPlansProps {
  floorPlans?: Array<{ id: string; name: string; image: string; area?: string }>;
}

export function FloorPlansViewer({ floorPlans }: FloorPlansProps) {
  const plans = floorPlans ?? [];

  if (plans.length === 0) {
    return (
      <div className="mt-12">
        <h2 className="text-xl font-semibold text-primary">Floor Plans</h2>
        <EmptyState icon="document" title="Floor plans unavailable" description="The agency has not uploaded floor plans for this property." />
      </div>
    );
  }

  const activePlan = plans[0].id;

  return (
    <div className="mt-12">
      <h2 className="text-xl font-semibold text-primary">Floor Plans</h2>
      <Tabs defaultValue={activePlan} className="mt-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto">
          {plans.map((plan) => (
            <TabsTrigger key={plan.id} value={plan.id}>
              {plan.name}
            </TabsTrigger>
          ))}
        </TabsList>
        {plans.map((plan) => (
          <TabsContent key={plan.id} value={plan.id} className="mt-4">
            <div className="relative aspect-video rounded-xl overflow-hidden bg-muted dark:bg-muted">
              <ImageWithFallback
                src={plan.image}
                alt={plan.name}
                fill
                className="object-cover"
                sizes="100vw"
              />
              <div className="absolute bottom-4 right-4 rounded-xl bg-card/90 px-3.5 py-1.5 text-sm font-medium dark:bg-card/90 shadow-sm ring-1 ring-border">
                {plan.area}
              </div>
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
