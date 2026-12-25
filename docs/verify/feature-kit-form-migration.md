# Feature Kit form migration — phase-one verification

**Scope:** Loftlancer isolated migration branch `feature/feature-kit-migration`; Feature Kit production registry release `36782c17`. The phase-one goal is form lifecycle compatibility, not replacing every field control. Neither Loftlancer's original checkout nor a deployed environment was changed.

## What migrated

30 source-level data-entry/managed `FormKit` roots in 29 files now use the released Form Kit: **14 directly, 16 through Loftlancer's temporary `@features/form-kit/legacy` adapter**. The adapter delegates validation, submission, pending locks, server-error focus and reset to the released core, rather than hosting a second form runtime. It uses the published layout plugin and the existing application-owned field controls; the latter are explicitly **not** counted as migrated Field Kit plugins.

| Source owner                  |  Roots | Forms                                                                                                                                                                                 |
| ----------------------------- | -----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Studio app (`apps/studio`)    |     10 | Create/minimal organization, onboarding join completion and plan, organization identity/profile, member search, ownership candidate search and selection, typed organization deletion |
| Web app (`apps/web`)          |      1 | Contact inquiry                                                                                                                                                                       |
| Auth module                   |      2 | Magic-link email, SSO email                                                                                                                                                           |
| Admin module                  |      1 | Ban details                                                                                                                                                                           |
| AI usage module               |      1 | Monthly spend cap                                                                                                                                                                     |
| Appearance preferences module |      1 | Appearance preferences                                                                                                                                                                |
| Device authorization module   |      1 | Device authorization                                                                                                                                                                  |
| Help module                   |      1 | Support ticket                                                                                                                                                                        |
| Organization module           |      4 | Creation wizard, invitations, members, settings                                                                                                                                       |
| Privacy module                |      1 | Data export                                                                                                                                                                           |
| Profile module                |      3 | Personal information, email change, avatar                                                                                                                                            |
| Regional preferences module   |      1 | Regional preferences                                                                                                                                                                  |
| Security module               |      1 | Typed account deletion                                                                                                                                                                |
| Storage module                |      2 | Named file/folder confirmation, access grant                                                                                                                                          |
| **Total**                     | **30** | Source roots; shared modules may produce multiple route-level instances.                                                                                                              |

Three native `<form>` elements remain intentionally: the Web help-center GET navigation search and two no-data Studio onboarding navigation actions (continue/skip). These are not form-state/validation workflows and retain their browser/server-action navigation semantics. Standalone filter/preference `FieldKit` groups also remain; phase two will migrate field capabilities separately. Button-only actions without data entry are not forms.

No old `@features/form` `FormKit` imports or application-local `useForm()` roots remain in `apps`/`modules`. Explicit confirmation remains required for prior click-only consequential workflows (organization/account deletion, admin ban, email change and spend-cap save); typing Enter alone must not execute these actions. The server owns authorization, mutation contracts, validation, persistence and billing policy as before.

## Registry and dependency provenance

- Feature Kit registry: <https://feature-kits.vercel.app/r/registry.json>.
- Core release entries used by the original pilot: `@feature-kit/form-kit-workspace` and `@feature-kit/field-text-workspace`.
- Layout entry: `@feature-kit/form-kit-layout-workspace`. Native shadcn dry-run and installation were performed in an empty disposable consumer fixture (seven new generated files, no overwrites). The published `form-layout.tsx` alone was imported and its `cn` dependency pointed at Loftlancer's existing UI utility. Repository formatting was applied; neither the shared Button nor the already adapted kit core was overwritten.
- `@features/form-kit/layout` exposes `FormShell`, `FormHeader`, `FormBody`, `FormSection` and `FormFooter`. The private app-specific migration adapter (`/legacy`) is not a published registry entry.
- Shared Base UI **1.9.0**, React Hook Form **7.91.0**, Zod **4.6.7** and React **19.3.1** resolve to identical workspace package instances in relevant consumers. No duplicate primitives or new CSS layer. The phase-one lockfile adds 62 lines of importer links/dependencies and removes none; frozen installation and supply-chain policy verification passed with 1,096 entries.

## Verification evidence

| Check                                    | Result     | Scope                                                                                                                                              |
| ---------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Repository Biome                         | Pass       | 2,160 files, no diagnostics                                                                                                                        |
| i18n presentation formatting             | Pass       | Repository check                                                                                                                                   |
| App TypeScript                           | 4/4 pass   | Auth, Studio, Web, Console                                                                                                                         |
| Form-related packages                    | 3/3 pass   | `@features/form-kit`, retained `@features/form`, pilot `@features/field-kit`                                                                       |
| Auth synthetic workflow suite            | 19/19 pass | Actual component/form logic with mocked auth/session/API                                                                                           |
| Studio synthetic workflow suite          | 19/19 pass | Actual onboarding/settings forms with mocked actions                                                                                               |
| Web/other synthetic workflow suite       | 10/10 pass | Actual contact, storage and other assigned form flows, mocked actions                                                                              |
| Explicit-submit regression suite         | 5/5 pass   | Click-only consequential operations, pending and retry checks; synthetic only                                                                      |
| Shared Form Kit boundary suite           | 2/2 pass   | Real retained text/email controls, official layout, detached form ID, mapped server field errors/focus, duplicate lock, retry/reset, safe fallback |
| Isolated browser fixture runs            | 13 pass    | Desktop, tablet, narrow mobile and RTL across tested fixtures; actual shared CSS, no observed overflow or JS errors in completed checks            |
| Existing native Node tests               | 33/33 pass | Account onboarding 4; organization 14; shell/navigation 9; billing 5; blob 1                                                                       |
| Existing embedded PostgreSQL integration | Pass       | All 30 migrations replayed; 6 synthetic tenant/isolation, partial-profile, ownership, concurrency and rollback service checks                      |

Synthetic suite totals are separate recorded runs; assertions may overlap. They do not represent 55 unique production workflows or fully authenticated end-to-end testing. The QA harnesses used injected synthetic data, mocked mutations, isolated browser profiles and no production credentials. Temporary test harnesses live outside the committed application tree because the repository currently has no declared browser/jsdom test runner. They should become a dedicated reproducible CI harness with explicitly declared dependencies in a subsequent verification milestone; don't treat transitive test tooling as a stable public interface.

### Standalone module type diagnostics

Direct `tsc --noEmit -p` checks pass for seven relevant module configurations (`ai-usage`, `auth`, `help`, `org`, `privacy`, `security`, `storage`). Five additional standalone module configurations expose existing alias and CSS-declaration holes when checked independently of their consuming app. Read-only baseline comparison against the original committed starting source `c55ad52` yielded no novel diagnostics (comparison by source file, TS diagnostic code and text, ignoring changed line offsets):

| Module                 | Baseline | Migrated | New diagnostic messages |
| ---------------------- | -------: | -------: | ----------------------: |
| admin                  |       12 |       12 |                       0 |
| appearance-preferences |      183 |      182 |                       0 |
| device-authorization   |        3 |        3 |                       0 |
| profile                |        3 |        3 |                       0 |
| regional-preferences   |      151 |      150 |                       0 |

The four app consumers passed their full TypeScript checks. Do not interpret the pre-existing standalone-module aliases as a new Form Kit regression or claim every isolated module configuration is clean.

## Reproduce the safe repository checks

From the isolated migration worktree, with its locked packages installed:

```sh
pnpm install --frozen-lockfile
pnpm exec biome check .
pnpm check:i18n
pnpm --filter auth --filter studio --filter web --filter console typecheck
pnpm --filter @features/form --filter @features/form-kit --filter @features/field-kit typecheck
```

Existing safe native cases (run as separate synthetic/test processes without live provider credentials):

```sh
pnpm --filter @modules/account-onboarding test
pnpm --filter @modules/org test
pnpm --filter @modules/shell test
pnpm --filter @packages/billing test
pnpm --filter @packages/blob test
```

The organization integration harness explicitly starts an isolated embedded PostgreSQL database and purges inherited provider credentials; the blob tests intercept the SDK transport. No live destructive/account/billing operations are part of these checks.

## Representative actual authenticated QA (2026-12-26 IST)

A fresh disposable archive of migration commit `a047cd77` installed the frozen lockfile offline. All 30 migrations replayed into embedded PostgreSQL/PGlite. Actual Next.js Auth and Studio routes used generated test secrets, synthetic users and organization, a localhost-only mail mock, and blocked outbound networking. No production credentials were read or used.

| Scenario                                                                                                               | Result |
| ---------------------------------------------------------------------------------------------------------------------- | ------ |
| Actual Auth sign-in UI, magic-link issuance and verification, optional location declined                               | Passed |
| Genuine Better Auth session persisted and recovered after page reload                                                  | Passed |
| Profile blank and overlength values rejected with no database mutation                                                 | Passed |
| Actual profile save trimmed the name, stored the exact value, and preserved email; cancel restored it                  | Passed |
| Studio owner invalid organization slug rejected; valid trimmed name stored through the actual organization API         | Passed |
| Logged-out Studio settings redirected to Auth                                                                          | Passed |
| Real synthetic member magic-link session; organization-update API rejected unauthorized write (HTTP 403), DB unchanged | Passed |
| Actual authenticated member settings page denied editing with no enabled submit                                        | Passed |

The actual Web contact form was also tested against the local mail mock: invalid input produced no mail; an initial delayed provider failure retained entered values, prevented duplicate submission and displayed localized recovery feedback; retry sent exactly one synthetic message. This exposed an existing Next.js server-action runtime error in the previously deployed source (a non-async object exported from a `"use server"` module). Moving only the idle-state object into the client resolved the error without changing the server action payload, rate limit, recipient, authorization, or provider behavior. Both successful Web runs had zero browser runtime exceptions.

The owner and member scenarios verified actual local application, API, and database behavior rather than mocks of form state. Onboarding-complete state was seeded only for synthetic fixture accounts to target the settings route. Mock mail and network restrictions prevented external side effects. The member run had zero browser runtime exceptions; blocked external Node attempts were package-registry update metadata. Remaining live-provider flows across all apps were not exercised, and no real user accounts were modified.

## Remaining gates

- Full authenticated walkthrough of every workflow across Auth, Studio, Console and Web remains outstanding. Representative actual Auth and Studio workflows passed the isolated checks below; Web contact also passed actual isolated action and recovery checks; explicit-submit guards and remaining forms have synthetic regression coverage. No production account or database writes were used during testing. Local optimized Next.js builds were deferred due disk capacity; release CI and hosted deployment checks are separate gates.
- Phase two: replace standard retained field controls and standalone Field Kit groups with compatible published Field Kit plugins; keep advanced/specialized app-owned field adapters independently configurable. No claim of full field migration yet.
- Review and require passing release CI and deployment readiness before promoting the migrated forms. The representative actual-auth QA is not a claim that every production workflow was exercised.

See [form and field policy](../features/form.md) and [consumer kit README](../../features/form-kit/README.md).
