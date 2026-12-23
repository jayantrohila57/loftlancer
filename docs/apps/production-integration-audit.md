# Production integration audit — 23 December 2026

Pre-launch infrastructure validation for the four standalone [Vercel projects](./vercel-deploy.md). This is a dated evidence snapshot, not a promise of continuous availability. No secrets are included. **Verified** means the described check passed; it does not imply every feature has been exercised.

| #   | Service            | Status and evidence                                                                                                                                                                                                                                                 |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | GitHub OAuth       | Verified: actual production sign-in and cross-app session/navigation.                                                                                                                                                                                               |
| 2   | Google OAuth       | Partial: actual OAuth redirect accepted without error; full sign-in/consent not exercised.                                                                                                                                                                          |
| 3   | Neon PostgreSQL    | Verified: four production DB readiness endpoints succeeded. Direct production inventory: 51 tables, 29 migrations.                                                                                                                                                  |
| 4   | Upstash Redis      | Verified: provider PING/PONG, approx. 4.3k commands shown, $0 usage cost at audit.                                                                                                                                                                                  |
| 5   | Vercel Blob        | Partial: original public avatar store retained; private store created and linked only to Auth Production. Zero existing org storage rows or user export requests. Four offline Blob/upload tests passed; live upload/download/trash test deferred by project owner. |
| 6   | Vercel AI Gateway  | Configured: provider key matched configured Loftlancer key; provider last-used indicator around one month earlier. No app consumer currently calls the text generation helper. No paid generation exercised.                                                        |
| 7   | Resend             | Verified: actual sign-in email received; SPF, DKIM, DMARC passed. Other email flows were not exercised.                                                                                                                                                             |
| 8   | Autumn             | Verified in sandbox: subscription active in Auth; webhook replay succeeded against the new standalone Auth URL. No live billing exercised.                                                                                                                          |
| 9   | Stripe             | Verified sandbox connection and matching existing test customers. No live charge or payment performed.                                                                                                                                                              |
| 10  | Sentry             | Verified: recent production spans, approximately 119k estimated spans over 14 days; no unresolved production issues in that audit window. Global-handler warnings remain a cleanup item.                                                                            |
| 11  | Better Stack       | Verified: all five uptime monitors operational; actual Auth and Web logs received using the configured source host with redacted body. Console telemetry build completed; follow-up log evidence for redeployed apps remains pending.                               |
| 12  | PostHog            | Verified: eight actual production events in the preceding hour. Analytics remains consent-aware.                                                                                                                                                                    |
| 13  | Google Analytics 4 | Verified: actual production traffic received during the preceding 48 hours.                                                                                                                                                                                         |
| 14  | Vercel hosting     | Verified: four standalone projects serving their assigned domains; per-app readiness checked. Latest Console telemetry deployment completed; Auth storage redeployment is underway, Studio redeployment deferred by project owner.                                  |
| 15  | Hostinger DNS      | Verified: canonical apex and standalone host routing; www (308), temporary web subdomain (307), and legacy application-path redirects verified.                                                                                                                     |

**Additional features outside the 15-service scope:** Vercel Web Analytics / Speed Insights were not enabled at project level during the earlier check. Google Search Console was not checked. Do not treat these as verified.

## Remaining release checks

1. Console telemetry deployment completed; check its health endpoints and actual received logs.
2. Finish the Auth private-store and multipart-origin deployment; Studio redeployment is deferred by the project owner. Auth's two cron schedules are enabled and the old project's cron jobs disabled.
3. Verify exact Studio-origin multipart preflight (204), untrusted-origin rejection (403), and unauthenticated approved-origin upload rejection (401) without writing storage data. Live file upload, download and trash smoke testing is deferred by the project owner until a later release; do not claim it passed.
4. Exercise full Google sign-in with appropriate consent and a test account when available. Exercise remaining transactional mail and billing flows in sandbox only.
5. Test AI Gateway generation only when a real feature consumes it and the test's cost/scope is approved.
6. Keep the legacy project disconnected from Git and with cron disabled. Before removal, confirm public Blob/Redis retention and obtain explicit approval.

No real customer data, paid generation, live payment or permanent deletion was needed for this audit.
