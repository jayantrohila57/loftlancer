# Unified frontend / API: planned release cutover

**Not deployed.** The consolidated local branch has one Next.js Node frontend and one dedicated Next.js Node API. Web, Auth and Studio routes are mounted in the frontend; business HTTP handlers live behind the API. The original Web/Auth/Studio implementations have moved to non-deployable `surfaces/` packages; unified mounts import them, and exactly two app directories remain. Console source has been removed from this branch, with Git history recoverable.

## Planned deployment shape

- New free Vercel project `loftlancer-frontend`; frontend project root: `apps/frontend`. Canonical public apex: `https://loftlancer.com`; paths `/<locale>`, `/auth/<locale>`, `/studio/<locale>`.
- New free Vercel project `loftlancer-api`; API project root: `apps/api`. Independently hosted backend origin, not registered yet; frontend uses server-only `LOFTLANCER_API_ORIGIN`. Keep trusted origins tightly scoped and preserve the public OAuth callback URLs under `/auth/api/auth/callback/…` through the frontend proxy.
- Frontend deployment should receive routing/public configuration only after no-server-secrets acceptance. API receives database, Better Auth, OAuth, Redis, Blob, email and other backend credentials, separately per environment.
- Console retirement requires no deletion of old data. A new dedicated free Neon database has been provisioned and initialized with all 30 migrations; old data remains untouched.
- Default local commands now run only frontend and API. Git history retains the legacy runtime configuration as a rollback reference.

## Release sequence

1. Run repository CI and local production bundle tests sequentially using a disposable development database and synthetic credentials; confirm the frontend can function without database/secret/provider keys.
2. Verify signed-in account and Studio actions, owner/member cross-tenant denial, unauthenticated/CSRF rejection, magic-link replay denial, public locale redirects, PWA manifest, raw file uploads, all existing API paths, and API health.
3. Confirm the chosen free-tier provider configuration; scope server secrets solely to the dedicated backend. Build one frontend and one backend artifact, avoiding repeated Vercel builds.
4. Stage protected production-target deployments without assigning live domains; verify callback, cron, webhook and API rewrite paths. Register OAuth callback changes only if necessary and after approval; retain existing callbacks until verified.
5. After health, routing, integration and rollback checks pass, move the public domain routing to the unified frontend and backend. Monitor CPU/request/errors and check rollback.
6. Only after successful cutover, review obsolete live Web/Auth/Studio/Console Vercel projects and domains. The user specifically authorized deleting the five obsolete Loftlancer Vercel projects after the fresh pair is live; verify no required scheduled jobs, traffic dependencies, integrations or data are still attached first. Do not delete Loftlancer.org, shared Neon/Upstash/Blob resources or other products.

Historical Console links in audit data remain as metadata but do not navigate to a retired UI. The deprecated Console URL configuration and trusted origin have been removed from the branch. Shared platform-admin authorization remains.

See [services and existing production project register](../services.md). New projects are authorized; old projects remain live until replacements are verified. Do not delete non-Vercel resources, rotate by revoking old credentials, or enable billing without explicit approval.
