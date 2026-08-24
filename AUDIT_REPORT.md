# PropertyHub production audit

Date: 2026-07-31  
Scope: current working tree before this remediation pass

## Executive summary

The application is a Next.js 15 App Router monolith with React 19, Supabase Auth/Postgres/Storage, Stripe Checkout, optional Redis/Resend/Google Maps integrations, and Vitest/Playwright tests. The architecture is understandable and the core listing repository, shared UI primitives, RLS intent, structured validation, and basic error/loading components are useful foundations.

The current product is not production-ready yet. The highest-risk findings are:

1. Multi-tenant database isolation is not consistently enforced. `agencies` has globally readable/updatable policies; several policies depend on `current_setting('request.agency_id')`, but the application only forwards an HTTP header and does not set a Postgres request setting. Storage writes are not tenant-scoped.
2. Visit, reminder, and calendar-sync endpoints mutate/read tenant data without authentication, authorization, or schema validation.
3. Core screens still present synthetic or local-only data: the admin dashboard uses generated revenue, funnel, agent, notification, task, and visit data; admin messages are entirely mock/local state; nearby-place responses fall back to randomized fake places. (Recommendations, trends, comparison, and favorites now use real listing/saved-property data.)
4. Onboarding creates an auth user and an agency as separate operations but does not create/link the profile or role required by the admin layout. A partial failure leaves orphaned records.
5. Billing/webhook persistence is not production-safe: Stripe is initialized from a possibly missing secret, webhook idempotency and subscription updates use the cookie-based anon server client, and checkout does not fail clearly when a price ID is missing.
6. The codebase has many unfinished controls, broken links, missing referenced image assets, mixed legacy/new design tokens, and a large set of ESLint warnings.

## Architecture and routing inventory

- Public site: `/`, `/listings/[id]`, `/map`, `/comparison`, `/favorites`, `/searches`, `/recommendations`, `/trends`, `/mortgage`, `/emi`, `/privacy`, `/terms`, and onboarding.
- Admin: protected dashboard layout under `/admin/(dashboard)` covering listings CRUD, inquiries, CRM, messages, notifications, analytics, billing/invoices, settings/profile/branding, users, audit logs, saved searches, calendar, API keys, automation, webhooks, usage, and comparison.
- API: auth recovery/verification, public inquiry submission, billing checkout, Stripe webhook, health, listings reviews/nearby, maps, messages, notifications, visits/reminders/sync, and admin CRUD/settings routes.
- Data layer: Supabase SSR clients, repository wrappers for agencies/listings/users/leads/reviews, direct Supabase calls in many pages/routes, Zod validation, lightweight logging/monitoring, and Redis-backed rate limiting with an in-memory fallback.
- Middleware: refreshes Supabase sessions, infers agency from hostname, redirects unauthenticated admin requests, and applies security headers.

## Feature status matrix

| Area | Status | Evidence / risk |
| --- | --- | --- |
| Public listing search | Partially working | Server-side pagination/filtering exists; bedroom filter is collected by UI but not applied by the repository. |
| Listing detail | Partially working | Gallery/inquiry/visit UI exists; favorite/share actions are not fully persisted; several image fallback assets are missing. |
| Listing CRUD | Partially working | Admin pages and repository exist; authorization and input handling need a single consistent path and stronger error reporting. |
| Authentication | Partially working | Supabase login/recovery flows exist; onboarding does not finish profile/RBAC provisioning and error messages expose provider details. |
| Authorization / tenancy | High risk | Route checks are inconsistent; SQL policies are permissive or depend on an unset request setting. |
| Inquiries | Working with gaps | Validation/rate limit/email notification exist; caller-supplied agency ID and property ownership are not reconciled server-side. |
| CRM / leads | Partially working | Lead routes/repository exist; dashboard and several UI actions still contain placeholders. |
| Messages | Mocked | `components/admin/MessagesClient.tsx` uses hard-coded conversations/messages and browser object URLs. |
| Calendar / visits | Broken for production | API routes have no auth/validation and calendar sync is a generated ID, not Google Calendar integration. |
| Notifications | Partially working | CRUD API exists; UX and permission coverage need final verification. |
| Billing | Partially working | Stripe Checkout/webhook paths exist; missing price/config safeguards and service-role persistence can break the flow. |
| Admin automation/webhooks | Partially working | Read APIs/pages exist; several page controls have no handlers and some tables are not created in the canonical schema. |
| Search/favorites/comparison | Partially working | Some pages use local/mock records rather than authenticated user-owned listing relations. |
| SEO | Partially working | Metadata/robots/sitemap/schema helpers exist; several referenced assets are absent, canonical/fragments are weak, and most routes lack page metadata. |

## UI/UX and accessibility findings

- The newer dark/premium token system is mixed with legacy `card`, `btn`, `input`, `text-primary`, and `muted-*` classes; pages do not read as one design system.
- Search appears twice on the homepage (inside the hero and again in the listings section), increasing cognitive load and duplicate work.
- Many controls are decorative or unimplemented (automation, webhook, newsletter, some admin actions). Users receive no pending/error/success feedback for those actions.
- Several interactive controls rely on icon-only buttons; many have titles but no robust accessible name/description or state announcement.
- Modal focus is moved on open but focus is not restored to the trigger and the implementation does not provide a complete focus trap.
- Reduced-motion support is not applied to Framer Motion/CSS animations.
- The mobile and tablet layouts need route-by-route verification; wide admin tables and CRM panels are likely to overflow.
- `Footer` links point to `/careers`, `/blog`, `/contact`, and `#` placeholders that are not implemented.
- Missing `/images/logo.png`, `/images/placeholder-avatar.svg`, `/images/floor-plan-placeholder.svg`, `/images/video-placeholder.svg`, and `/og-image.png` cause broken visual/SEO fallbacks.

## Backend, database, performance, and security findings

- Admin dashboard selects `views` from listings although the canonical listings table does not define it, and filters profiles by a `role` column that is not present; those queries silently degrade to empty data.
- `SupabaseUserRepository.getAllUsers` performs N+1 role/permission queries.
- Listing search has a location index but uses leading-wildcard `ILIKE`, so the index is not useful for the current search pattern. Composite/partial indexes need to follow actual query predicates.
- Rate limiting uses a shared Redis (Upstash REST) store when `UPSTASH_REDIS_REST_URL`/`REDIS_URL` (plus token) is configured, via an atomic `EVAL` increment with TTL. Falls back to process-local memory only for local non-production development; in production without Redis it denies requests rather than silently allowing unlimited traffic.
- Security headers are missing a nonce-based CSP strategy and the current `connect-src` does not cover every configured external integration. HSTS should be environment-aware for local HTTP.
- Error reporting is gated to non-production in `handleError`, the inverse of the expected operational behavior.
- Webhook storage lacks a clear service-role/admin client path and duplicate event insertion is not handled atomically; retries can return 500 instead of safely acknowledging an already stored event.
- User creation calls `supabase.auth.admin.createUser` through the regular SSR client and generates a random password without a real invite/reset delivery flow.
- The root schema and migrations have drifted: application pages reference invoices, webhooks, automation rules, and other tables that are not obviously present in the canonical schema files.
- Public maps/nearby endpoints have no rate limit and can be used to proxy expensive external requests. Nearby fallback data is randomized and must not be presented as real data.
- Secrets are not printed by this audit, but runtime configuration should be validated at the boundary and service-role access must stay server-only.

## Baseline verification

- `npm run test`: 4 files, 49 tests passed (historical; current suite is 10 files / 105 tests).
- `npm run lint`: exits successfully but reports a broad set of unused variables and hook dependency warnings.
- `npm run typecheck`: initially failed while the parallel build regenerated `.next/types`; it must be rerun serially after generated output is stable.
- `npm run build`: failed with `EPERM` opening `.next/trace` on Windows during concurrent/generated-output contention; rerun serially after stopping other Next processes and clearing only the generated `.next` directory if necessary.
- `npm run test:e2e`: coverage is only two smoke tests (homepage title and admin login navigation); it does not cover the requested user flows.

## Remediation order

1. Secure/validate the unauthenticated mutation and external-proxy routes; harden tenant context and billing/webhook persistence.
2. Make onboarding provision the profile and initial role reliably; remove or clearly label mock data and unimplemented controls.
3. Fix broken links/assets, missing metadata, canonical/sitemap/schema correctness, and consistent responsive/accessibility primitives.
4. Reduce lint/type debt, remove dead/mocked code where a real backend exists, add focused unit/API/e2e coverage, then run serial production build and smoke QA.

## Remediation update

The following high-risk items were addressed in this working tree:

- Added server-only Supabase admin access for webhook/billing persistence, explicit Stripe configuration checks, duplicate webhook acknowledgement, and production error reporting.
- Added tenant helper functions, agency-scoped RLS policies, storage path restrictions, and an auth-user trigger that provisions the agency, profile, and initial role. Onboarding now passes metadata to that transaction instead of creating orphan-prone client-side agency records.
- Added authenticated, permission-checked, schema-validated, agency-scoped visit, reminder, and calendar-sync handlers with consistent authorization responses. Public inquiry ownership checks and maps/nearby rate limits/validation were tightened; randomized nearby data was removed.
- Replaced dashboard synthetic metrics and mock admin messaging with persisted queries and the messages API. Fixed invalid dashboard columns, bedrooms filtering, broken links, missing fallback assets, sitemap fragments, and canonical social-image references.
- Improved shared button/input/modal semantics, focus restoration, reduced-motion handling, favorite state announcements, stateful saved-search feedback, responsive mobile layout, and the critical hero paint path. Removed invalid nested link/button markup from primary CTAs and extracted server-safe button variants.
- Removed fake public map data and replaced it with truthful empty states until a maps provider is configured. The comparison page now uses real listing inventory. Removed the duplicate robots route and configured the declared Next image quality.

## Final verification

- `npm run typecheck`: passed.
- `npm run test`: 10 test files, 105 tests passed.
- `npm run test:e2e`: 2 tests passed (homepage and admin-login navigation).
- `npm run build`: passed; 78 static/dynamic routes generated successfully. Build still reports the existing Edge-runtime compatibility warning from Supabase middleware and webpack cache-size advisories.
- `npm run lint`: passed with zero ESLint warnings or errors. Next.js still reports the expected deprecation notice for `next lint`.
- Browser smoke QA: fresh homepage verified at mobile width with visible hero content and no horizontal overflow. Desktop/tablet route-by-route testing still needs authenticated test fixtures and real integration credentials.

## Remaining production prerequisites

- Apply both new Supabase migrations in the deployment project and verify RLS/storage policies against a real multi-agency fixture.
- Configure `SUPABASE_SERVICE_ROLE_KEY`, Stripe secrets/prices, Resend, Redis, and map provider credentials; the app now fails clearly or shows an explicit unavailable state when optional services are absent.
- Rate limiting already uses shared Redis (Upstash REST) when configured; for serverless/edge deployments verify the Redis endpoint scales and consider edge-level limiting as an additional layer.
- Complete real Google Calendar/SMS integrations, CRM bulk assign/status UX, persisted public comparison selection, and map geocoding/marker rendering. These are now identified as unavailable rather than represented by fake data.
- Expand Playwright coverage for authenticated CRUD, billing webhooks, permissions, favorites, inquiries, messaging, and responsive admin surfaces.

## Unused-code cleanup update

- Removed orphaned `lib/mock-data.ts`, duplicate `lib/middleware_1.ts`, and stray `c`/`debug.log` artifacts.
- Removed unused chart variants/imports, dead animation definitions, unused component state/setters, unused map and calendar handlers, unused UI props, and unused notification/settings scaffolding.
- Removed the uncalled saved-search alert helper and tightened repository agency checks instead of leaving unused tenancy parameters.
- Added stable callback dependencies for keyboard shortcuts, CRM loading, and map loading effects.
