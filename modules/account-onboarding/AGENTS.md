# Module `account-onboarding`

Personal account setup checklist for the Auth app (independent of Studio onboarding).

| Path                 | Role                                                      |
| -------------------- | --------------------------------------------------------- |
| `server/`            | oRPC procedures, progress persistence, derivation signals |
| `client/components/` | Account overview “Get started” card                       |
| `utils/`             | Step IDs, progress resolution (pure), Zod schemas         |

Apps mount UI via `@modules/account-onboarding`; API via `securityRouter.accountOnboarding`.

**Database:** tables `account_onboarding` / `account_onboarding_steps` ship in migration
`0026_overconfident_avengers`. Apply with `pnpm --filter @packages/drizzle db:migrate` (or
`pnpm --filter auth db:migrate`) on every environment before using the checklist; without it,
`getProgress` fails when the repository queries missing relations.
