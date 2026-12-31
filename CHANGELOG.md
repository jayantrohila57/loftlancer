# Changelog

All notable changes to **loftlancer-template** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this monorepo follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
with one product version in the root `package.json`. Workspace packages are
private and are not published on their own.

This file records only user-facing changes: new features, removals, breaking
changes, and user-visible behavior changes. Internal refactors, dependency
bumps, and implementation details are omitted.

| Range   | Meaning                                   |
| ------- | ----------------------------------------- |
| `0.x.y` | Template and pre-launch iteration         |
| `1.0.0` | Reserved for the first stable product cut |

Dates use IST (UTC+5:30). Reference issues or PRs as `(#123)` when applicable.
See [docs/releasing.md](./docs/releasing.md) for the release procedure and how
to write entries.

## [Unreleased]

### Changed

- Present personal account and organization settings in separate, responsive workspace dialogs while retaining their existing routes and permissions.
- Show the Loftlancer mark in the signed-in sidebar with its collapse control at the bottom.

## [0.1.1] - 2026-12-27

### Changed

- Radio and checkbox groups have individually associated labels, and contact form validation uses clear localised messages.

## [0.1.0] - 2026-12-26

### Added

- Studio organization management history, security connection inventory, searchable member directory, and complete organization profile settings.
- Join onboarding includes a finish step for choosing a default organization.
- Studio onboarding now starts with a choice to create or join an organization.
- Studio onboarding lets users request organization access and lets organization admins review requests.
- Studio organization creation onboarding now supports selecting a plan and inviting teammates.

### Changed

- Organization ownership transfer, invitation permissions, membership controls and settings search/navigation now follow the verified organization and role.
- Auth settings use consistent page headings, link rows, responsive toolbars and account deletion feedback.
- Auth settings organize account, security, activity, preferences, privacy and support into clear sections, with organization management linked to Studio. Existing page URLs remain valid.

- Studio onboarding confirms payment setup before continuing to teammate invitations.
- Completed create or join onboarding now redirects users away from invitation steps they no longer need.

- Auth account overview: a dismissible “Get started with Loftlancer” checklist for personal account setup (email, profile, sign-in methods, language, appearance, and privacy), separate from Studio onboarding.

### Removed

- Removed the current Studio onboarding screens while the onboarding flow is rebuilt.

### Added

- Studio onboarding can create an organization using its name and URL.
- Studio onboarding can show and respond to received organization invitations.
- Studio onboarding plan and teammate steps now use the shared step layout.
- Studio onboarding's organization step now has a shared header, page tabs, and progress-aware footer.
- Studio onboarding now shows the proposed steps in an aside.
- Auth account support tickets (create and view in Help & support) with email to support.
- Auth account help overview links to the public help center and contact page on the marketing site.
- Public legal pages (Terms, Privacy, Cookie Policy) on the marketing site with localized copy (`en-us`, `en-in`, `es-es`).
- Sign-in legal notice and recording of terms acceptance for new accounts.
- Cookie consent banner on web, auth, and studio; analytics loads only after consent.
- Email verification on sign-up, a verify-email landing page, and **Resend verification** on the profile screen; organization invitations require a verified email before accept, with a clear prompt to verify.
- Change email from profile (confirmation to your current address, then verification at the new address).
- Sign-up and magic link reject disposable email domains; OAuth sign-in explains when an email is already registered with another provider and should be linked from Connected accounts.
- Studio now includes the full Auth organization, billing, subscription, AI usage, storage, and resource activity screens, including AI model usage, usage history, limits and alerts, storage files, storage activity, and trash.
- Studio organization home: a short onboarding flow when you have no organization, an organization switcher, and org-scoped pages for members, invitations, roles, ownership, billing, usage, and activity.
- Marketing pricing page with Starter, Pro, Studio, and Enterprise tiers (placeholder prices), a comparison table and FAQ, a sign-in gate before Pro checkout, and success, cancel, and failure pages after subscription purchase.
- Subscription plans in the billing settings: Free and Paid, usage meters with 80% and 100% warnings, upgrade, cancel at period end, a customer billing portal, and an invoice list with PDF links.
- Studio settings billing page and a console admin view to review an organization's plan and usage and grant or override a plan.
- A 7-day grace period after a failed payment, then a downgrade to Free. Organizations that are over a plan limit stay read-only; existing files are not deleted.

### Changed

- Accepting an organization invitation during onboarding now opens the joined organization's workspace.
- Accepting an organization invitation now asks for confirmation.
- The Studio onboarding header now includes an account menu with sign-out.
- Organization onboarding collects type and description, and invitation lists can be filtered by organization type.
- Studio onboarding invitations load in batches, show the total, and indicate when the list ends.
- Organization onboarding now reports URL availability and check failures while entering details.
- Received organization invitations now use a clearer alert row with an organization icon.
- Studio onboarding pages now show the same language and theme header as sign-in.
- The post-sign-in continue page now shows a loading indicator.
- Auth sign-in pages now have a header with language and theme controls.
- Studio opens the workspace sidebar only after onboarding is complete and organization access is verified.
- Auth error and not-found pages now show clearer recovery actions, and error pages can show a reference to share with support.
- After email verification, welcome and first-login now continue into Studio. Organization billing, usage, and settings are available there; the existing Auth account pages are unchanged for now.
- Studio is split into three areas with their own sidebars: Organizations (`/organizations`), the org workspace (`/{org}` for home, usage, and activity), and Settings (`/settings/{org}` for general, members, invitations, roles, billing, ownership, and danger). Old `/{org}/settings` and `/{org}/billing` addresses redirect to the new settings paths.

- Start Pro trial on the pricing page no longer loops between sign-in and the pricing page. Signed-in users go to checkout; signed-out users are sent to sign-in once.
- Contact messages can now be submitted successfully; if delivery fails, entered details are retained and the form can be retried without duplicate submissions.

## [0.0.1] - 2026-11-15

### Added

- Initial release.

[Unreleased]: https://github.com/white-ai/loftlancer-template/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/white-ai/loftlancer-template/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/jayantrohila57/loftlancer/compare/v0.0.1...v0.1.0
[0.0.1]: https://github.com/jayantrohila57/loftlancer/releases/tag/v0.0.1
