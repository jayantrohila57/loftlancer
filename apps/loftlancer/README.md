# Loftlancer modular monolith

One Next.js application serves Marketing, Auth, Studio, and all 46 HTTP API routes. Reusable implementation stays in source-only surfaces packages and existing modules, features, and packages. Console remains deferred. The API request/response boundary is preserved; UI server actions can invoke canonical server-only services directly without an internal HTTP hop.

Public locale routes: /<locale>, /auth/<locale>, /studio/<locale>. API routes: /api/_, /auth/api/_, /studio/api/*. All share one origin; no private API reverse proxy is needed.

Local QA: copy .env.example to ignored .env and configure a disposable database, synthetic secret, and local application URLs. Never place real secrets in public NEXT_PUBLIC_* variables, source, or docs.

- pnpm --filter loftlancer dev (localhost:3011)
- pnpm --filter loftlancer typecheck
- pnpm --filter loftlancer build (local build, not deployment)
- pnpm --filter loftlancer start
- Manually check localhost health, sign-in, account/Studio routes, owner authorization and cron rejection against the running app.

Deployment remains separately reviewed; do not enable provider billing or automatic deployment.
