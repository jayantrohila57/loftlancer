# Consolidated API (migration checkpoint)

Copy the development-only `.env.example` to an ignored `.env` and configure a disposable database and local auth secret. Run `pnpm --filter api dev` on port 3010. This app mounts the current authenticated API handlers, retaining `/auth/api/*`, Studio invitation/health routes, Web billing/health routes, and existing guarded diagnostics. It intentionally contains no frontend.

This is an **unreleased compatibility checkpoint**, not a production cutover. The old apps still own their source handlers and are running as before. Do not change OAuth callbacks, move domains, switch the Vercel services, or point this at the production database before frontend migration and signed-in route parity are verified.

## Checks

- `pnpm --filter api typecheck`
- `pnpm --filter api test` verifies route parity and HTTP method coverage.
- `pnpm --filter api test:smoke` verifies six live loopback-only public and authorization status checks after the service starts.
