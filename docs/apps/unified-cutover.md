# Modular monolith release and cutover

**Target: one application and one Vercel project.** The user clarified that `apps/` must contain only one full-stack app (`apps/loftlancer`), with frontend and backend in a single Next.js runtime. The earlier split deployment is superseded and preserved as a rollback checkpoint. The new API project already holds fresh dedicated cloud configuration and its default Vercel hostname passed isolated API checks. The separate new frontend build was canceled before alias assignment. Jayant then explicitly confirmed permanent removal of all seven Loftlancer Vercel projects; verified zero remain, with four Blob stores, Free Redis, Neon databases, domain registration and Hostinger DNS intact. The old project domain assignments/deployments and remaining Vercel-only secrets no longer exist.

## Boundaries

- App mounts existing Web/Auth/Studio UI and 46 HTTP route handlers under canonical same-origin paths. Shared packages and domain modules remain independently maintainable, not deployable apps. Console source is retired from the branch; schema/permissions/history stay.
- UI and routes call validated server-only domain services. API route adapters and framework Server Actions share input schemas/permission contracts. No intra-monolith network calls or duplicated business logic. Keep browser-facing API contracts and scoped DTOs separate from repositories/credentials; if a domain is extracted later, swap the adapter and add explicit remote transport tests.
- Server-only production credentials belong solely to the combined runtime. `NEXT_PUBLIC_*` must never contain secrets; client build output and session DTOs must not include DB/OAuth/provider/session token values. Use independent ignored dev/prod configuration. The production-only key backups stay local (0600) and excluded from uploads.
- Canonical host `https://loftlancer.com`, OAuth callback `/auth/api/auth/callback/...`; retain deep links from `auth.loftlancer.com` and `studio.loftlancer.com` via explicit host-to-path redirects.

## Release gate

1. Full local tests, typecheck, lint, i18n and production build with disposable local database/synthetic credentials. Confirm exactly one deployable app, all 46 routes mounted, auth/client data no secret exposure, account/session and organization functionality/cross-tenant permissions, locale redirects, PWA assets, cron rejection, storage contracts.
2. Create **one** new free Vercel project `loftlancer`, root `apps/loftlancer`, after the local gate is green. Attach only the preserved dedicated Loftlancer resources; restore owner-only recoverable secrets using protected input and reissue lost write-only credentials without revoking old provider keys. Verify environment names, server-only targets, explicit build/install and no automatic domain assignment.
3. One protected production-target monolith deployment with custom aliases skipped. Test health, public routes, same-origin API, auth/cookie/owner-denial, and canonical/legacy routing. After verified acceptance, promote new project, move apex and compatible legacy domains; verify DNS/SSL and sign-in. Keep original DNS mail records unmodified.
4. After healthy cutover verify the team contains exactly one Loftlancer project, all preserved resources remain available and unrelated projects untouched. All seven old projects were deleted on explicit user approval; no live rollback is available, so retain local Git checkpoints, deployment logs, and a secure configuration inventory. Do not delete provider resources, domains, old keys, or enable billing.

See [service register](../services.md) for verified plan, resource, credential and provider details. Google test-only consent remains restricted until hosted acceptance/public readiness. Optional monitoring/billing/AI credentials remain unconfigured in the fresh service; no paid plan enabled.

## Completed release (2026-12-30)

The only deployable app is `apps/loftlancer`. Local automated test files were retired at user direction after passing 49 unit/Node and seven isolated PostgreSQL assertions; earlier Git checkpoint `3470db4` retains the suite. Frozen install, lint, i18n, serial typechecks, 605 static entries, 24 local public/authorization/legacy checks, ten synthetic authenticated smoke checks and browser bundle secret-sentinel checks passed. Keep the lint/typecheck/build and manual smoke gates for future releases.

One new Hobby project `loftlancer` was provisioned (ID `prj_8vI0ceyZnhbJkINBBZpvQuNfxciE`) and one production-target build from `7ef8a9b` completed in 398.5 seconds. Deployment `dpl_8atid1YLYdkA16msP7YpvjEcdFnA` was promoted successfully. All five authorized existing domain aliases and certificates verified; public smoke passed 12/12. No DNS changes, paid upgrade, new console, provider deletion or production user writes occurred. Public Google OAuth remains Testing; real social login and mail delivery were not exercised. See service register for configured and deferred providers.

## Corrective visual and locale-first release

All original Web/Auth/Studio source remains in `surfaces/`; Tailwind must explicitly scan `surfaces/*/src/**/*.{ts,tsx}` so the production bundle contains each surface’s responsive, arbitrary-value and layout utilities. The prior deployment omitted that source scope; visual validation found missing hero sizes and stacked desktop footer. The corrected production build includes every representative missing rule.

Canonical browser routes are `/<locale>/...`, `/<locale>/auth/...` and `/<locale>/studio/...`. Independent root-layout groups retain original UI providers and render trees. Legacy `/auth/<locale>` and `/studio/<locale>` URLs redirect permanently with query strings retained; API and OAuth callbacks remain nonlocalized. The central locale URL helper handles UI links, callbacks, email destinations and authorization returns without modifying API bases. PWA start URL and security/crawler exclusions follow the new browser route scheme.

Local production build and 605 static entries, i18n and lint passed. Actual desktop and 390px phone visual checks confirmed responsive hero typography (72/36 px), footer columns and no document overflow; Auth sign-in also renders correctly. A disposable local magic-link user reached Studio, switched language to English (India) and opened the organization wizard, which rendered a desktop two-column/phone stacked layout without overflow. No remote mail or production data was used.

Deferred UI refinement: narrow marketing header search affordance crowds the logo at 390px. The emergency correction restores the original responsive classes without redesigning header/navigation; address this separately in a future planned UI pass.
