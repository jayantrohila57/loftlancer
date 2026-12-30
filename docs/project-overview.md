# Loftlancer project and migration reference

## Product

Loftlancer is the freelancer-support product at `loftlancer.com`. Its intended scope is account identity, organization/workspace onboarding and management, client validation, planning and collaboration, resource/AI usage, billing, privacy, and support. The current development checkout contains account, security, organization and onboarding infrastructure; marketing descriptions are not proof that all advertised workflows are implemented.

## Architecture and deployment

| Current surface                                  | Responsibilities                                                    | Target                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Web (`surfaces/web`)                             | Marketing, pricing, legal, help, contact                            | Single frontend                                                                                                      |
| Auth (`surfaces/auth`)                           | Sign-in, account preferences/security, HTTP API, auth hooks, cron   | Frontend + dedicated API                                                                                             |
| Studio (`surfaces/studio`)                       | Organization selection/onboarding, workspace, settings and usage    | Single frontend                                                                                                      |
| Former Console                                   | Administrative views                                                | Retired from this branch; shared permission logic, schemas, migration history and historical audit metadata retained |
| Frontend (`apps/frontend`, migration checkpoint) | Existing Web/Auth/Studio routes in one runtime, dedicated API proxy | One frontend                                                                                                         |
| API (`apps/api`, migration checkpoint)           | Dedicated HTTP service exposing existing handlers                   | One API backend                                                                                                      |

Next.js App Router + React + TypeScript, Tailwind/UI, pnpm and Turbo. `packages/` owns shared SDK integrations; `features/` reusable organisms; `modules/` business capabilities; `apps/` presentation/runtime composition. Keep business behavior in modules and do not reinvent Feature Kit components.

Current live configuration is unchanged. Existing Vercel projects/subdomains may be historical or standalone; inspect live configuration before a cutover. The target is one frontend and one backend project, same-origin API gateway or carefully scoped cookies/CORS, with public route compatibility.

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

No production credentials were downloaded or created for this migration.

## Migration order and acceptance gates

1. Preserve development and production git history; stage changes on a local isolated branch. **Done.**
2. Mount existing HTTP endpoints under one API service, preserving methods, handlers and legacy paths (including `/auth/api/auth/callback/…`). **Checkpoint implemented; all 31 legacy HTTP route files mounted. Production build and local route/authorization checks passed.**
3. Consolidate frontend route trees. Preserve public `/<locale>`, `/auth/<locale>`, and `/studio/<locale>` paths; carefully handle Next basePath removal, three root layouts, locale namespace collisions, asset scope and deep links. Migrate each independently tested route family; avoid merging locale messages without resolving duplicate keys. **Source-backed unified frontend route mounts and scoped locale navigation implemented; local verification and build gate ongoing.**
4. Remove frontend-owned API dispatch and server-action transport only after moving equivalent functionality to the authoritative backend. Existing Studio onboarding and organization-management mutations, Web contact, server-side session and database reads are now routed through dedicated typed API transport in unified mode. The final integrated no-secrets frontend gate remains.
5. Verify browser sign-in/out, Google/GitHub and magic link, account pages, workspace creation/join/invitations/members/ownership/billing, organization permissions, notification read state, uploads/private storage, usage, MCP, UI responsiveness, cron auth and webhook signatures with a disposable database and synthetic inputs.
6. Verify CI, production build artifact and secret scans before a consolidated release. Change domains, OAuth callback registrations and legacy routing only once explicitly approved. Keep previous deployments available for rollback, and avoid extra Vercel builds while team CPU is constrained.

## Local commands

```bash
pnpm install --frozen-lockfile
pnpm check:ci
pnpm --filter api typecheck
pnpm --filter api test
pnpm --filter frontend typecheck
# Dedicated API in terminal 1 (see its environment template):
pnpm --filter api dev
# Unified frontend in terminal 2:
pnpm --filter frontend dev
# Or start the two unified development runtimes together:
pnpm dev:unified
```

Use port 3010 for the isolated API and 3011 for the unified frontend. Old Web/Auth/Studio implementations are source-only packages under `surfaces/`; there are exactly two deployable directories under `apps/`. Console is retired locally. Do not use the production DB for migration testing. API-only health can be tested without a DB; anonymous auth checks need a valid development DB URL at initialization. Signed-in browser QA requires a disposable local DB and configured dev authentication.

## Open decisions

- Final API runtime: the current dedicated API checkpoint uses Next route handlers to preserve their request context. If Fastify parity with Timestate is desired, migrate the transport separately from the auth/route consolidation with explicit parity tests.
- Preserve current paths and bookmarks; prefer a same-origin proxy over CORS complexity. Do not change OAuth provider callbacks until routing is verified.
- Console source/runtime removed from this branch; Git history remains recoverable, no paid tier changes, no deployment yet.

## Local checkpoint evidence

- All 30 existing Drizzle migrations applied to a temporary in-memory PostgreSQL-compatible database using installed PGlite and its loopback-only socket adapter. Real production or personal data was not accessed.
- Dedicated API compiled; six live production-bundle smoke checks passed, plus expected database-unavailable behavior. Later, the disposable DB returned healthy through the unified frontend.
- Synthetic magic-link initiation and verification through the unified frontend's API path created a real Better Auth session; the one-time link was rejected on replay. No external email was sent. Account-provider, activity (valid query), appearance, location, sessions, OpenAPI/reference and Studio invitation reads passed. Billing correctly returned organization-required for a synthetic user without an organization.
- Public Web/Auth/Studio health paths return 200 with an isolated healthy database; all guarded Sentry diagnostic aliases return 404 with no diagnostic token.
- Actual Google/GitHub callbacks, paid billing flows, remote Blob/Redis, production domain routing, and every signed-in mutation remain unverified; production deployment is not authorized by this checkpoint.
