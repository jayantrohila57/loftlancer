# Vercel deployment references

> **Historical current-production reference only.** The existing live services are intentionally unchanged. The consolidation branch targets one frontend (`apps/frontend`) and one dedicated API (`apps/api`); see [cutover plan](./unified-cutover.md). Console is retired from branch source, not deleted in Vercel.

## Historical standalone projects

The production topology is four standalone Vercel projects from one pnpm/Turborepo monorepo. The original multi-service deployment remains available only as a rollback reference; root [`vercel.json`](../../vercel.json) describes that legacy topology, not the current production routing.

Local development remains multi-port: [Web](./web-dev.md), [Auth](./auth-dev.md), [Studio](./studio-dev.md), [Console](./console-dev.md).

## Production routing

| Project              | App root       | Canonical public URL             | Next.js basePath |
| -------------------- | -------------- | -------------------------------- | ---------------- |
| `loftlancer-web`     | `apps/web`     | https://loftlancer.com           | none             |
| `loftlancer-auth`    | `apps/auth`    | https://auth.loftlancer.com/auth | `/auth`          |
| `loftlancer-studio`  | `apps/studio`  | https://studio.loftlancer.com    | none             |
| `loftlancer-console` | `apps/console` | https://console.loftlancer.com   | none             |

Web is canonical on the apex. `www.loftlancer.com` redirects permanently (308) to the apex; the temporary `web.loftlancer.com` redirects (307) to the apex. Auth retains its fixed `/auth` base path and OAuth/API paths. Studio and Console run at their standalone roots; do not configure the old `NEXT_BASE_PATH=/studio` or `/console` for these projects.

For legacy bookmarks, the apex Web app redirects `/auth/:path*` to the Auth host with `/auth` intact, and `/studio/:path*` and `/console/:path*` to their standalone hosts without the old mount prefix. These 307 redirects are enabled only for the configured standalone production origins and preserve the trailing path.

## Sequential deployment

1. Validate the change in `loftlancer-development`; follow the release workflow into `loftlancer-production`.
2. Select the affected standalone project. Build one app at a time rather than building all four simultaneously.
3. Install command from its app root: `cd ../.. && pnpm install`. Keep the dependency graph managed by Turborepo.
4. Use the memory-limited, filtered production build commands from each app root:

   | App     | Command                                                          |
   | ------- | ---------------------------------------------------------------- |
   | Auth    | `cd ../.. && pnpm turbo run build --filter=auth -- --webpack`    |
   | Web     | `cd ../.. && pnpm turbo run build --filter=web -- --webpack`     |
   | Studio  | `cd ../.. && pnpm turbo run build --filter=studio -- --webpack`  |
   | Console | `cd ../.. && pnpm turbo run build --filter=console -- --webpack` |

   Use the existing memory-limited production build settings; do not change local dev bundlers solely for deployment.

5. Wait until the deployment is Ready, verify the domain and smoke tests, and only then build the next project. For changes crossing an Auth API/client boundary, deploy Auth first and its dependent client next.

## Environment and shared services

Each Vercel project owns its environment variables; configure shared credentials consistently only in apps that consume them. Follow [environment setup](../env-setup.md), keep secrets server-only, and retain environment-specific credentials for Preview and Production. Never copy production secrets into documentation or commit them to Git.

| Variable / group                                                | Production configuration                                                              |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                                  | Shared Neon PostgreSQL production database                                            |
| `BETTER_AUTH_SECRET`                                            | Consistent shared session signing secret                                              |
| `BETTER_AUTH_URL` / `NEXT_PUBLIC_AUTH_APP_URL`                  | `https://auth.loftlancer.com/auth`                                                    |
| `BETTER_AUTH_COOKIE_DOMAIN`                                     | `loftlancer.com` for HTTPS shared sessions                                            |
| `APP_PUBLIC_URL`                                                | Each app's canonical URL                                                              |
| `WEB_APP_URL`                                                   | `https://loftlancer.com`                                                              |
| `STUDIO_APP_URL`                                                | `https://studio.loftlancer.com`                                                       |
| `CONSOLE_APP_URL`                                               | `https://console.loftlancer.com`                                                      |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`           | Shared Redis wherever required for session/rate limiting                              |
| OAuth, Resend and Autumn                                        | Auth/provider credentials per environment; OAuth callbacks include the Auth base path |
| `CRON_SECRET`                                                   | Auth only; never browser-exposed                                                      |
| `BLOB_READ_WRITE_TOKEN` / `BLOB_STORE_ID`                       | Auth only; public avatar store                                                        |
| `BLOB_PRIVATE_READ_WRITE_TOKEN` / `BLOB_PRIVATE_STORE_ID`       | Auth only; private organization documents and privacy exports                         |
| `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_*`, `OBSERVABILITY_TRACING_*` | Error reporting and tracing; secrets server-only                                      |
| `BETTER_STACK_SOURCE_TOKEN` / `BETTER_STACK_INGESTING_HOST`     | Server-side log ingestion                                                             |
| `BETTERSTACK_API_TOKEN` / `BETTERSTACK_STATUS_PAGE_ID`          | Web status UI                                                                         |
| `NEXT_PUBLIC_POSTHOG_*` / `NEXT_PUBLIC_GA_MEASUREMENT_ID`       | Consent-aware analytics as appropriate to each app                                    |
| `MCP_RESOURCE_URL`                                              | `https://auth.loftlancer.com/auth/api/mcp`                                            |

Auth owns sign-in, session APIs, organization storage RPC and upload, avatar upload, privacy export, billing webhook and cron routes. Studio and Console consume the appropriate server APIs and shared data; do not distribute Auth-only storage credentials.

### Blob separation

- Public profile avatars retain the original public store and their public URLs.
- Organization documents and personal data exports use a distinct private store, with scoped, expiring signed reads. No implicit public or OIDC fallback is permitted.
- Both private credentials must refer to the same private store and must differ from the original public store. Do not relabel or replace the public credentials.
- Studio multipart upload uses the absolute Auth URL including `/auth`, sends credentials, and accepts only the exact configured Studio origin (or the Auth same origin). CORS does not replace session validation or organization membership checks.
- Inventory and migrate any existing private objects before switching stores; the pre-cutover DB inventory found no organization storage items or personal export requests. Do not silently fall back to public storage.

OAuth callback URLs must include Auth's base path, for example `https://auth.loftlancer.com/auth/api/auth/callback/github` and the equivalent Google callback. Redirects and trusted client origins must be exact HTTPS first-party values.

## Scheduled jobs and rollback

Only the standalone Auth project runs production cron jobs. [`apps/auth/vercel.json`](../../apps/auth/vercel.json) defines:

| Path                           | UTC schedule              |
| ------------------------------ | ------------------------- |
| `/auth/api/cron/storage-purge` | `0 3 * * *` (03:00 daily) |
| `/auth/api/cron/billing-grace` | `0 4 * * *` (04:00 daily) |

The legacy combined project has Git disconnected and its cron jobs disabled to prevent duplicate deployment and scheduled effects. Preserve the old deployment as rollback reference. It still retains two team resources (the public Blob store and Redis); do not remove it until their retention and continued access are verified and removal is approved. Do not reconnect Git or re-enable legacy cron jobs as part of routine standalone releases. For a failed standalone release, roll back that project's deployment to a known-good compatible build first. If switching domains or restoring legacy routing becomes necessary, coordinate deployment versions, app origins, authentication, and one active scheduler before enabling any jobs. Never run the old and new schedulers simultaneously.

## Smoke tests

Check `GET /api/health` and `GET /api/health/db` on each app, using `/auth/api/health` and `/auth/api/health/db` on Auth. Confirm HTTP 200 and `ok: true`, apex routing, old bookmarks, Auth login/session and cross-app navigation. Test provider-backed features individually; a green DB probe or build does not establish that all integrations work.

See [production integration audit](./production-integration-audit.md), [Better Stack](../betterstack.md) and [health checks](../modules/health-checks.md).
