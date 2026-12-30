# Loftlancer project and migration reference

## Product

Loftlancer is the freelancer-support product at `loftlancer.com`. Its intended scope is account identity, organization/workspace onboarding and management, client validation, planning and collaboration, resource/AI usage, billing, privacy, and support. The current development checkout contains account, security, organization and onboarding infrastructure; marketing descriptions are not proof that all advertised workflows are implemented.

## Architecture and deployment

**Modular monolith:** one deployable Next.js App Router application at `apps/loftlancer`, containing all public UI, authenticated UI, server actions, HTTP route handlers and scheduled routes. Web, Auth and Studio are logical route surfaces, not separate applications or Vercel projects. Console source is retired; shared permissions and migration history remain.

| Source area       | Responsibility                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| `apps/loftlancer` | Composition root, scoped layouts/routes, thin HTTP and server-action adapters, middleware, deployment configuration |
| `surfaces/web`    | Marketing, pricing, legal, help and contact UI; server-only contact service                                         |
| `surfaces/auth`   | Identity and account UI, auth bootstrap, scoped integrations and HTTP adapters                                      |
| `surfaces/studio` | Organization/workspace UI, server-only onboarding and management services, typed action schemas                     |
| `modules/`        | Domain-owned business logic, repositories, query/mutation contracts, permission checks                              |
| `features/`       | Reusable UI and framework capabilities; no deployment runtime                                                       |
| `packages/`       | Shared infrastructure/SDKs, DB/auth/storage/email/billing integrations                                              |

Use one canonical public origin (`https://loftlancer.com`) and existing paths `/<locale>`, `/auth/<locale>`, `/studio/<locale>`, `/auth/api/*`, `/studio/api/*`, `/api/*`. Server-rendered data and Server Actions should call typed server-only domain services directly; browser requests use same-origin thin validated HTTP adapters. Never import DB/provider credentials into client components or expose a token through a session DTO. Keep API contracts, validation, ownership checks and narrow module boundaries so a domain can later be extracted without changing its callers. Do not use HTTP loopback inside the monolith.

The earlier two-build checkpoint is historical: the new backend project passed hosted database and authorization tests; its unaliased separate frontend build was canceled after the user's explicit monolith requirement. The user subsequently authorized and verified deletion of all seven former Loftlancer Vercel projects. The domain registration and external DNS, all four Blob stores, dedicated Redis and Neon databases remain. Create exactly one fresh free `loftlancer` Vercel project only after the monolith passes local checks; restore recoverable configuration and reissue essential lost write-only credentials. No live domain reassignment until acceptance.

## Third-party services

See the [verified service register](services.md) for current cloud project/plan/resource/variable-name evidence and safe retirement constraints.

| Service                             | Role                                                                | Configuration/source                                                  |
| ----------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Vercel                              | Current hosting, deployments, private/public Blob and optional cron | Root `vercel.json`, `packages/blob`                                   |
| Neon/PostgreSQL                     | Relational data, Drizzle schemas and migrations                     | `packages/drizzle`                                                    |
| Better Auth                         | Sessions, OAuth, organization/roles, device and MCP authentication  | `packages/better-auth`, existing Auth bootstrap                       |
| Google OAuth / GitHub OAuth         | Social sign-in                                                      | Separate OAuth client IDs, secrets and callback URLs per environment  |
| Resend                              | Transactional email, magic links                                    | `packages/resend`                                                     |
| Upstash Redis                       | Shared rate limits                                                  | `packages`/modules using Redis; preserve existing Loftlancer resource |
| Autumn / Stripe                     | Billing, subscriptions and payment provider (sandbox during QA)     | `packages/billing`, `modules/billing`                                 |
| Vercel AI SDK / AI integration      | AI provider access and metering                                     | `packages/ai`, `modules/ai-usage`                                     |
| Sentry, Better Stack, OpenTelemetry | Errors, logs, traces and health reporting                           | `packages/sentry`, `packages/observability`, `docs/betterstack.md`    |
| PostHog / GA4                       | Consent-gated analytics                                             | `packages/posthog`, `packages/analytics`                              |
| Hostinger DNS                       | Existing domain management                                          | External; do not change before release                                |

This is a source-backed integration inventory, not confirmation that each third-party credential or live resource is active.

## Environment contract

[Environment setup and complete variable reference](env-setup.md) is authoritative. Runtime validation is in `packages/t3-env/src/server/env.ts` and `packages/t3-env/src/client/env.ts`. Per-app `.env` and `.env.local` are ignored; never copy real secret values into docs, client variables, git, or logs. Use separate development and production values, with production secrets scoped to the service requiring them.

- Routing: `APP_PUBLIC_URL`, `WEB_APP_URL`, `STUDIO_APP_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_COOKIE_DOMAIN`, `WEB_PREVIEW_APP_URL`, public Auth and Studio URL variables.
- Database/auth: `DATABASE_URL`, `DB_POOL_MAX`, `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY`, Google/GitHub OAuth IDs and secrets, device client IDs/scopes/verification URL, trusted OAuth client IDs. Match secrets only where trusted server runtimes actually require them.
- Services: Resend, Autumn, Blob, Upstash, Sentry, Better Stack, OTLP, MCP limits, support address and cron secret; exact names and usage in the full reference.
- Public variables are only non-secret configuration: public auth/studio origins, version, optional consent-gated analytics identifiers and Sentry DSN.

Production credentials have been provisioned in the new Vercel project; recoverable values only are backed up in owner-only ignored files, never committed. See the service register for exact verified scope and remaining write-only backup limitations.

## Migration and acceptance

1. Preserve history and the previous working split checkpoint (`345a297`, `b946573`). Keep legacy cloud projects/resources until validated replacement.
2. Mount all 46 HTTP route files and UI route mounts in the single app; keep same request validation, owner/organization authorization, auth callbacks, cron/webhook and storage semantics. Remove physical separate app directories and external rewrites.
3. Use direct server-only typed domain services inside the monolith and keep thin HTTP adapters as extraction boundaries. Explicitly separate the route/UI namespace from transport decisions. Test that secrets and session bearer tokens do not leak into client output.
4. Run frozen install, full lint/i18n/typecheck, route and service checks, local production bundle and synthetic end-to-end auth/account/Studio actions with a disposable database. No real mail, payment or production data in local tests.
5. Perform one protected production-target Vercel monolith build against the fresh free resources, smoke health/authorization/public UI, verify user sign-in and legacy redirects, then migrate domains after acceptance. Retain rollback until live healthy.

## Local commands

```bash
pnpm install --frozen-lockfile
pnpm check:ci
pnpm --filter loftlancer typecheck
pnpm dev
```

Use the single app's local port and ignored development-only `.env` template. Do not use a production DB in local tests. `apps/` should contain only `loftlancer`; `surfaces/` are source-only packages. See [cutover procedure](apps/unified-cutover.md) for hosted readiness and pending retirement.

## Evidence and open checks

- Historical split checkpoint: 30 repository migrations applied to a disposable PGlite database; synthetic magic-link and organization/action tests passed, production bundles passed. The new hosted API's fresh Neon check returned healthy, social provider availability true, anonymous session null, membership and cron requests rejected (401).
- The current monolith must independently pass the full local build, synthetic auth/organization and public/legacy routing smoke, and protected hosted smoke before promotion. Real Google/GitHub callback, uploads with remote stores, billing, and full responsiveness remain unverified on the monolith until their actual tests pass.

## Automated tests removal

At Jayant’s explicit request, 15 tracked unit/integration/route/smoke/type-test files were removed along with unused test-only commands and the two direct PGlite integration-test dependencies. Earlier commit `3470db4` preserves the automated suite. Immediately before removal, 49 Node test cases and seven isolated organization/DB integration assertions passed, after correcting two missing source aliases. Ongoing release checks retain frozen install, Biome, i18n, TypeScript, production build and manual synthetic localhost/hosted smoke. Guarded Sentry diagnostic routes are runtime code, not test-suite files, and are preserved.

### Final local monolith verification (2026-12-30)

After removing the automated files, 2,465-file Biome, i18n and 45/45 TypeScript tasks passed. The compiled production monolith generated 605/605 entries; all six health endpoints are dynamic and no synthetic server-only DB/auth/encryption/cron sentinels appeared in client static chunks. 24 manual public, API health, owner/cron/CSRF denial and legacy-host redirect probes passed. A fictional local-only magic link created a verified session, replay was denied, and the response DTO excluded its bearer token. A synthetic organization and membership were created in the disposable 30-migration loopback database; owner member-list returned 200, forged actor and organization were rejected. Ten further compiled-runtime signed-in account/Studio health, session/owner/action and settings page probes passed with the local test DB pool restricted to one connection. No external email, production data or billing was used. Local QA processes shut down.
