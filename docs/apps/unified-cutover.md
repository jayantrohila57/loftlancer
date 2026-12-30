# Unified frontend / API: planned release cutover

**Not deployed.** The consolidated local branch has one Next.js Node frontend and one dedicated Next.js Node API. Web, Auth and Studio routes are mounted in the frontend; business HTTP handlers live behind the API. The old source packages are retained where unified mounts still import implementations. Console source has been removed from this branch, with Git history recoverable.

## Planned deployment shape
- Frontend project root: `apps/frontend`. Canonical public apex: `https://loftlancer.com`; paths `/<locale>`, `/auth/<locale>`, `/studio/<locale>`.
- API project root: `apps/api`. Independently hosted backend origin, not selected or registered yet; frontend uses server-only `LOFTLANCER_API_ORIGIN`. Keep trusted origins tightly scoped and preserve the public OAuth callback URLs under `/auth/api/auth/callback/…` through the frontend proxy.
- Frontend deployment should receive routing/public configuration only after no-server-secrets acceptance. API receives database, Better Auth, OAuth, Redis, Blob, email and other backend credentials, separately per environment.
- No production database schema edits or data deletion are required by the Console retirement; preserve platform admin roles, activity records, existing database migrations, organization resources and billing data.
- Default local commands now run only frontend and API. Legacy Web/Auth/Studio commands are explicit rollback references.

## Release sequence
1. Run repository CI and local production bundle tests sequentially using a disposable development database and synthetic credentials; confirm the frontend can function without database/secret/provider keys.
2. Verify signed-in account and Studio actions, owner/member cross-tenant denial, unauthenticated/CSRF rejection, magic-link replay denial, public locale redirects, PWA manifest, raw file uploads, all existing API paths, and API health.
3. Confirm the chosen free-tier provider configuration; scope server secrets solely to the dedicated backend. Build one frontend and one backend artifact, avoiding repeated Vercel builds.
4. Stage protected preview deployments only after explicit release approval; verify callback, cron, webhook and API rewrite paths. Register OAuth callback changes only if necessary and after approval; retain existing callbacks until verified.
5. After acceptance and user approval, move the public domain routing to the unified frontend and backend. Monitor CPU/request/errors and check rollback.
6. Only after successful cutover, review obsolete live Web/Auth/Studio/Console Vercel projects and domains. The Console project must not be deleted automatically; verify no scheduled jobs, traffic dependencies, integrations or data first, then separately approve live retirement. Do not delete Loftlancer.org, shared Neon/Upstash/Blob resources or other products.

Historical Console links in audit data remain as metadata but do not navigate to a retired UI. The deprecated Console URL configuration and trusted origin have been removed from the branch. Shared platform-admin authorization remains.
