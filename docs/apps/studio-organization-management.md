# Studio organization management

## Management areas

Studio uses the verified organization from the route, not a client-selected session organization, for management reads and mutations. Current roles are owner, admin, manager, member.

- General: identity/URL/logo plus editable profile, business, contact, location, legal, and branding. Owners/admins can save. Quick-created organizations can complete the missing required contact and regional fields in settings. Managers can view identity only.
- Members: tenant-scoped name/email search, ordered 25-row pages, confirmed role changes or removal of eligible members. Owners and self are protected from ordinary member editing.
- Invitations: permission-aware create, resend and cancellation; separate access-request inbox. Owner/admin can manage admin invitations; manager is limited to manager/member invitations.
- Roles: the live four-role capability matrix; custom role definitions are not enabled.
- Security & SSO: read-only organization-bound OIDC/SAML inventory, never the credentials. Provider registration remains platform-admin-owned. Domain verification, policy enforcement and SCIM are not implemented.
- Management history: tenant-owned and visible to owners/admins only. The new table stores action, timestamp, actor ID, subject ID and permitted role changes, not profile fields, email addresses or secrets. Existing account activity remains private. Profile updates, ownership transfer, and request review record within their DB transactions. Better Auth mutations use observed after-hooks and report recording failure to logging; this is operational history, not guaranteed immutable compliance audit or historical backfill.
- Ownership: dedicated transactional transfer, fresh actor/target membership, new owner promoted and old owner made admin; ordinary role or removal endpoints cannot demote/remove an owner.
- Membership/danger: non-owners can leave. Owners must transfer first. Direct self-service deletion fails closed for organizations with members, pending invitations, files, SSO connections or a billing binding; a complete provider-aware dissolution workflow is still required for nonempty organizations.
- Billing, usage, and storage retain existing sandbox entitlements and routes. No live charging or file upload test.

## Rollout

The organization suite (`pnpm --filter @modules/org test`) replays all migrations in an ephemeral embedded PostgreSQL database, exercises real scoped services and verifies rollback on failed history writes. It does not use local or production credentials. The additive migration `0029_organization_management_history.sql` must be applied to the intended deployment database before promoting the UI. Promote only after successful role/tenant regression and browser checks. Deploy Studio and Auth together for API hook consistency; other apps need not be promoted. Do not apply this migration or deploy from an unrelated/stale production branch.

## Remaining production verification

Disposable multi-tenant test organizations: each role, concurrent owner operations, expired invitations, join requests, legacy/minimal profile persistence, history isolation, and deletion refusal with active dependencies. Browser review at desktop and mobile, keyboard navigation, error states, and first-time create/join paths. Sandbox billing only. Future enterprise domain verification, enforced SSO, SCIM, teams and custom roles require defined policies and real use cases.
