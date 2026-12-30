# Environment setup (Loftlancer)

Normative validation lives in `@packages/t3-env` (`packages/t3-env/src/server/env.ts`, `packages/t3-env/src/client/env.ts`). Each Next app loads env from **its own directory** (`process.cwd()`): server values in **`.env`**, browser/public values in **`.env.local`**.

**Ports:** [infra/ports.md](../infra/ports.md)

## Consolidation checkpoint

The isolated API service is at `apps/api` (port 3010). Use a separate ignored `apps/api/.env` containing **development-only** server values drawn from the Auth template. Never reuse production data for local QA. Existing per-app configuration stays intact until the unified frontend and API cutover. See [project overview](project-overview.md) for the target architecture and integration inventory.

## Quick start

```bash
# Per app (auth is the richest template)
cp apps/auth/.env.example apps/auth/.env
cp apps/auth/.env.local.example apps/auth/.env.local
cp apps/web/.env.example apps/web/.env
cp apps/web/.env.local.example apps/web/.env.local
cp apps/studio/.env.example apps/studio/.env
cp apps/studio/.env.local.example apps/studio/.env.local
cp apps/console/.env.example apps/console/.env
cp apps/console/.env.local.example apps/console/.env.local

# Optional infra overrides
cp infra/db/postgres/.env.example infra/db/postgres/.env
cp infra/redis/.env.example infra/redis/.env
cp infra/autumn/.env.example infra/autumn/.env
cp scripts/infra/runtime.env.example scripts/infra/runtime.env
```

Shared secrets (`BETTER_AUTH_SECRET`, `DATABASE_URL`, `ENCRYPTION_KEY`, OAuth, Resend, Autumn, etc.) must match across apps that share auth and the database.

| App     | Port | Server `.env`       | Client `.env.local`       |
| ------- | ---- | ------------------- | ------------------------- |
| web     | 3001 | `apps/web/.env`     | `apps/web/.env.local`     |
| auth    | 3002 | `apps/auth/.env`    | `apps/auth/.env.local`    |
| studio  | 3003 | `apps/studio/.env`  | `apps/studio/.env.local`  |
| console | 3004 | `apps/console/.env` | `apps/console/.env.local` |

---

## App URLs (development defaults)

| Variable                     | Typical value                      | Used by               |
| ---------------------------- | ---------------------------------- | --------------------- |
| `APP_PUBLIC_URL`             | `http://localhost:3001` (web) etc. | Per-app public origin |
| `BETTER_AUTH_URL`            | `http://localhost:3002/auth`       | Server auth API       |
| `NEXT_PUBLIC_AUTH_APP_URL`   | `http://localhost:3002/auth`       | All clients           |
| `WEB_APP_URL`                | `http://localhost:3001`            | Auth redirects        |
| `STUDIO_APP_URL`             | `http://localhost:3003`            | Auth redirects        |
| `CONSOLE_APP_URL`            | `http://localhost:3004`            | Auth redirects        |
| `NEXT_PUBLIC_STUDIO_APP_URL` | `http://localhost:3003`            | Optional client       |

---

## Server variables (`@packages/t3-env/server`)

| Variable                                                             | Required                             | Description                                                           |
| -------------------------------------------------------------------- | ------------------------------------ | --------------------------------------------------------------------- |
| `NODE_ENV`                                                           | default `development`                | `development` \| `test` \| `production`                               |
| `DATABASE_URL`                                                       | for DB features                      | Postgres URL ([health check](modules/health-checks.md))               |
| `DB_POOL_MAX`                                                        | optional                             | Shared `pg` pool max connections                                      |
| `BETTER_AUTH_SECRET`                                                 | auth                                 | Min 32 chars — `openssl rand -base64 32`                              |
| `BETTER_AUTH_URL`                                                    | default `http://localhost:3002/auth` | Better Auth server base                                               |
| `APP_PUBLIC_URL`                                                     | default `http://localhost:3001`      | This app’s public URL                                                 |
| `WEB_APP_URL` / `STUDIO_APP_URL` / `CONSOLE_APP_URL`                 | optional                             | Post–sign-in destinations (auth app)                                  |
| `CONSOLE_ADMIN_EMAILS`                                               | console                              | Comma-separated platform admin emails                                 |
| `ENCRYPTION_KEY`                                                     | optional dev                         | 64 hex chars — `openssl rand -hex 32`                                 |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`                          | optional                             | OAuth                                                                 |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`                          | optional                             | OAuth; callback `http://localhost:3002/auth/api/auth/callback/github` |
| `RESEND_API_KEY` / `RESEND_FROM`                                     | optional                             | Magic link email                                                      |
| `AUTUMN_API_BASE_URL`                                                | default `http://localhost:4002`      | Self-hosted OSS or cloud API origin                                   |
| `AUTUMN_SECRET_KEY`                                                  | billing                              | `am_sk_…` from Autumn dashboard                                       |
| `AUTUMN_WEBHOOK_SECRET`                                              | webhooks                             | Self-hosted / dashboard signing secret                                |
| `AUTUMN_PLAN_ID_FREE` / `AUTUMN_PLAN_ID_PAID`                        | optional                             | Plan IDs (e.g. `free`, `paid`)                                        |
| `AUTUMN_X_API_VERSION`                                               | optional                             | Match self-hosted OSS max API version                                 |
| `SUPPORT_EMAIL`                                                      | optional                             | Account help mailto                                                   |
| `BILLING_PAYMENT_GRACE_DAYS`                                         | optional                             | Days after payment failure before downgrade                           |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`                | optional                             | Per-plan rate limits                                                  |
| `BETTER_STACK_SOURCE_TOKEN`                                          | optional                             | Log shipping                                                          |
| `BETTER_STACK_INGESTING_HOST`                                        | optional                             | Verified Better Stack HTTPS source host; omit to use the legacy host  |
| `BETTERSTACK_API_TOKEN` / `BETTERSTACK_STATUS_PAGE_ID`               | optional                             | Web `/status` ([betterstack.md](betterstack.md))                      |
| `MCP_RESOURCE_URL`                                                   | optional                             | MCP resource URL                                                      |
| `OAUTH_TRUSTED_CLIENT_IDS`                                           | optional                             | Trusted OAuth clients (comma-separated)                               |
| `BETTER_AUTH_DEVICE_*`                                               | optional                             | RFC 8628 device flow                                                  |
| `MCP_RATE_LIMIT_*`                                                   | optional                             | MCP rate limit tuning                                                 |
| `OBSERVABILITY_TRACING_PROVIDER`                                     | default `none`                       | `none` \| `otel` \| `sentry`                                          |
| `OBSERVABILITY_TRACING_ENABLED`                                      | optional                             | `true` / `false`                                                      |
| `OTEL_EXPORTER_OTLP_*` / `OTEL_SERVICE_NAME`                         | optional                             | OpenTelemetry export                                                  |
| `SENTRY_DSN` / `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | optional                             | Server Sentry + source maps                                           |
| `SENTRY_TEST_TOKEN`                                                  | optional                             | 32+ chars for `/api/sentry-test` routes                               |
| `NEXT_PUBLIC_SENTRY_DSN`                                             | optional                             | Also validated on server for SSR                                      |
| `NEXT_PUBLIC_APP_VERSION`                                            | default `0.0.1`                      | Release badge (often set in `next.config`)                            |
| `SKIP_ENV_VALIDATION`                                                | optional                             | `true` skips Zod validation (CI/tools)                                |

### Used in apps / Turbo (not all in `t3-env` schema)

| Variable                                                  | Purpose                                                                                       |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `CRON_SECRET`                                             | Bearer token for Auth cron routes (`/api/cron/*`) — [vercel-deploy.md](apps/vercel-deploy.md) |
| `AI_GATEWAY_API_KEY` / `AI_GATEWAY_BASE_URL`              | Vercel AI Gateway                                                                             |
| `BLOB_STORE_ID` / `BLOB_READ_WRITE_TOKEN`                 | Public Vercel Blob store for profile avatars                                                  |
| `BLOB_PRIVATE_STORE_ID` / `BLOB_PRIVATE_READ_WRITE_TOKEN` | Separate private Vercel Blob store for organization files and personal data exports           |
| `KV_*` / `REDIS_URL`                                      | Vercel KV / Redis (aliases often mirror Upstash)                                              |
| `POSTHOG_PROJECT_ID` / `POSTHOG_PERSONAL_API_KEY`         | Server-side PostHog (build/deploy)                                                            |
| `AUTH_SECURITY_TEST_DATABASE_URL`                         | Security test DB                                                                              |
| `VERCEL_SERVICES` / `NEXT_BASE_PATH` / `RELEASE_REPO_URL` | Deploy / monorepo tooling                                                                     |

---

## Client variables (`@packages/t3-env/client` → `.env.local`)

| Variable                                               | Required        | Description                              |
| ------------------------------------------------------ | --------------- | ---------------------------------------- |
| `NEXT_PUBLIC_AUTH_APP_URL`                             | **yes**         | Auth app URL including `/auth` base path |
| `NEXT_PUBLIC_STUDIO_APP_URL`                           | optional        | Studio origin                            |
| `NEXT_PUBLIC_SENTRY_DSN`                               | optional        | Browser Sentry                           |
| `NEXT_PUBLIC_APP_VERSION`                              | default `0.0.1` | Injected via `next.config` in each app   |
| `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` | optional        | Product analytics (web/studio)           |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID`                        | optional        | Google Analytics (web)                   |

Studio/console also set `NEXT_PUBLIC_BASE_PATH` in `next.config.ts` (not via `.env.example`).

---

## Infra env files

### `infra/db/postgres/.env`

| Key                 | Default           |
| ------------------- | ----------------- |
| `POSTGRES_USER`     | `postgres`        |
| `POSTGRES_PASSWORD` | `postgres`        |
| `POSTGRES_DB`       | `loftlancer_auth` |
| `POSTGRES_PORT`     | `4003`            |

### `infra/redis/.env`

| Key          | Default |
| ------------ | ------- |
| `REDIS_PORT` | `4004`  |

### `infra/autumn/.env`

| Key                | Example                                                           |
| ------------------ | ----------------------------------------------------------------- |
| `DATABASE_URL`     | `postgresql://postgres:postgres@host.docker.internal:4003/autumn` |
| `REDIS_URL`        | `redis://host.docker.internal:4004`                               |
| `AUTUMN_API_PORT`  | `4002`                                                            |
| `AUTUMN_VITE_PORT` | `4001`                                                            |

See [infra/autumn/README.md](../infra/autumn/README.md).

### `scripts/infra/runtime.env`

| Key                 | Values               |
| ------------------- | -------------------- |
| `CONTAINER_RUNTIME` | `podman` \| `docker` |

---

## Templates (committed examples)

### `apps/auth/.env` (excerpt)

```env
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:4003/loftlancer_auth
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3002/auth
AUTUMN_API_BASE_URL=http://localhost:4002
WEB_APP_URL=http://localhost:3001
STUDIO_APP_URL=http://localhost:3003
CONSOLE_APP_URL=http://localhost:3004
CONSOLE_ADMIN_EMAILS=
```

Full template: [apps/auth/.env.example](../apps/auth/.env.example).

### `apps/auth/.env.local`

```env
NEXT_PUBLIC_AUTH_APP_URL=http://localhost:3002/auth
NEXT_PUBLIC_STUDIO_APP_URL=http://localhost:3003
```

### `apps/web/.env` / `.env.local`

Server: `APP_PUBLIC_URL`, `DATABASE_URL`, optional Better Stack / OTEL — [apps/web/.env.example](../apps/web/.env.example).

Client: `NEXT_PUBLIC_AUTH_APP_URL`, optional PostHog / GA — [apps/web/.env.local.example](../apps/web/.env.local.example).

### `apps/studio/.env` / `.env.local`

Same auth secret/URL as auth; `APP_PUBLIC_URL=http://localhost:3003` — [apps/studio/.env.example](../apps/studio/.env.example).

### `apps/console/.env` / `.env.local`

`CONSOLE_ADMIN_EMAILS`, shared `BETTER_AUTH_*` — [apps/console/.env.example](../apps/console/.env.example).

---

## Health checks

```bash
curl -sS http://localhost:3002/auth/api/health/db
curl -sS http://localhost:3001/api/health/db
```

Details: [modules/health-checks.md](modules/health-checks.md).

## Deploy

Production env on Vercel: [apps/vercel-deploy.md](apps/vercel-deploy.md).
