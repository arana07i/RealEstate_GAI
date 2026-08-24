# Property Recommendation Engine

This document describes the recommendation/ranking system used by the
`/recommendations` page. It is intentionally a **rules-based recommendation and
ranking engine**, not machine learning. All behaviour is deterministic and
auditable.

## Data sources (real, not sample)

Recommendations are derived from the signed-in user's genuine activity in the
database, scoped to their agency:

- `saved_properties` (joined to listings)
- `recently_viewed` (joined to listings)
- `inquiries` created by the user (joined to listings)
- `saved_searches` (filter previews: location, price range, bedrooms)

If the user has no activity, the page falls back to real featured listings from
the live inventory.

## How a preference profile is built

`derivePreferenceProfile()` aggregates the signals above into:

- **Budget range** – median interacted price ± 25%, or the explicit bounds from
  saved searches when present.
- **Preferred locations** – lower-cased location substrings from interacted
  listings and saved searches.
- **Minimum bedrooms / bathrooms** – the strongest requirement expressed.
- **Preferred amenities** – amenities present in at least half of the interacted
  listings.

## Scoring

`scoreListing()` adds weighted points (maximum 100):

| Signal        | Weight |
| ------------- | ------ |
| Budget match  | 30     |
| Location match| 25     |
| Bedrooms      | 15     |
| Bathrooms     | 10     |
| Amenities     | 10     |
| Quality/engagement | 10 |

Each matched signal appends a human-readable `reason` so the UI can explain
*why* a property was recommended. Listings the user has already saved, viewed, or
inquired about are excluded from results.

## Explainable recommendations

In addition to the match score, every recommendation carries an `Explanation`
built by `explainListing()` (see `lib/recommendations.ts`). An explanation is
fully deterministic and made up of **factors**, each of which is supported by
real input data:

| Factor                         | Weight  | Contributes to score | Source                              |
| ------------------------------ | ------- | -------------------- | ----------------------------------- |
| Budget fit                     | 30      | Yes                  | profile budget derived from activity |
| Location fit                   | 25      | Yes                  | profile preferred locations         |
| Bedrooms fit                   | 15      | Yes                  | profile min bedrooms vs listing     |
| Bathrooms fit                  | 10      | Yes                  | profile min bathrooms vs listing    |
| Amenities fit                  | 10      | Yes                  | profile preferred amenities         |
| Listing quality / engagement   | 10      | Yes                  | featured flag, photos, description  |
| Saved-property similarity      | 0-10    | No (explain only)    | saved_properties listings           |
| Recently-viewed similarity     | 0-10    | No (explain only)    | recently_viewed listings            |

### Consistency guarantee

`Explanation.matchScore` is **always identical** to the score produced by
`scoreListing()`, because the factors are derived from the same
`scoreFactors()` function. The similarity factors are flagged
`contributesToScore: false` and are purely explanatory — they never alter the
audited match score.

### Positive vs. missing-fit reasons

Each factor exposes an optional positive `reason` (why it matched) and an
optional `negativeReason` (a data-backed *missing fit*, e.g. "Price is above
your budget"). The UI renders positive reasons under **"Why this matches"** and
missing-fit reasons in a muted section so the user understands both the match
and its limits.

### Factors that require data not present

`property_type_fit`, `investment_objective` and `rental_yield / ROI` are only
included when the underlying data is stored on the listing. The current listing
schema does **not** carry these fields, so those factors are intentionally
omitted rather than fabricated. When such data becomes available, the engine can
be extended without changing the scoring weights.

## Code locations

- `lib/recommendations.ts` – pure profile derivation, scoring, ranking, and
  explanation (unit tested in `lib/recommendations.test.ts`)
- `lib/recommendations-loader.ts` – loads real signals + candidate listings and
  attaches an `Explanation` to each recommendation (unit tested in
  `lib/recommendations-loader.test.ts`)
- `app/(site)/recommendations/page.tsx` – renders ranked results with scores and
  a "Why this matches" explanation section

There is no AI/ML model, no external recommendation service, and no training
data. The algorithm is fully described here and covered by unit tests in
`lib/recommendations.test.ts`.
