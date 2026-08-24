interface AmenitiesGridProps {
  amenities?: string[];
}

const DEFAULT_AMENITIES = [
  'Swimming Pool',
  'Gym',
  'Parking',
  'Garden',
  'Security',
  'Lift',
  'Power Backup',
  'Water Supply',
  'Clubhouse',
  'Children Play Area',
  'Library',
  'Tennis Court',
];

export function AmenitiesGrid({ amenities }: AmenitiesGridProps) {
  const displayAmenities = amenities && amenities.length > 0 ? amenities : DEFAULT_AMENITIES;

  return (
    <div className="mt-12">
      <h2 className="text-xl font-semibold text-text-primary mb-6">Amenities</h2>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {displayAmenities.map((amenity) => (
          <div
            key={amenity}
            className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-card px-3.5 py-3 text-sm font-medium text-text-secondary transition-all duration-200 hover:border-accent/60 hover:bg-accent/5"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            {amenity}
          </div>
        ))}
      </div>
    </div>
  );
}