import assert from "node:assert/strict"
import { existsSync } from "node:fs"
import { registerHooks } from "node:module"
import test from "node:test"

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/"))
      return nextResolve(
        new URL(
          `../../../surfaces/studio/src/${specifier.slice(2)}.ts`,
          import.meta.url
        ).href,
        context
      )
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      if (
        error.code === "ERR_MODULE_NOT_FOUND" &&
        specifier.startsWith(".") &&
        !specifier.endsWith(".ts")
      )
        return nextResolve(`${specifier}.ts`, context)
      throw error
    }
  },
})

const {
  isValidOrganizationSlug,
  organizationSlugFromName,
  ORG_RESERVED_SLUGS,
} = await import("../src/utils/org.slug.ts")
const { isInvitationAcceptable, invitationAssignsOwnerRole } = await import(
  "../src/utils/validation/org.invitation-role.ts"
)
const { resolveOwnershipTransfer } = await import(
  "../src/utils/org.ownership-policy.ts"
)
const { mergeSetup } = await import("../src/utils/org.setup-merge.ts")
const { orgRoleHasPermission, resolveOrgProductRole } = await import(
  "../src/shared/org.organization-access-control.ts"
)
const { validateCreateOrganizationInput } = await import(
  "../src/utils/validation/org.create.schema.ts"
)
const memberships = [
  { id: "owner-row", userId: "owner", role: "owner" },
  { id: "admin-row", userId: "admin", role: "admin" },
  { id: "manager-row", userId: "manager", role: "manager" },
  { id: "member-row", userId: "member", role: "member" },
]

test("reserved route segments and malformed organization slugs cannot be created", () => {
  for (const slug of [
    ...ORG_RESERVED_SLUGS,
    "two--words",
    "UPPER",
    "bad/name",
    "a".repeat(49),
  ]) {
    assert.equal(isValidOrganizationSlug(slug), false, slug)
    assert.equal(
      validateCreateOrganizationInput({ name: "Demo", slug, setup: null })
        .success,
      false,
      slug
    )
  }
  assert.equal(isValidOrganizationSlug("good-workspace"), true)
  assert.equal(
    validateCreateOrganizationInput({
      name: "Demo",
      slug: "good-workspace",
      setup: null,
    }).success,
    true
  )
})

test("generated slugs fit the actual shared route constraints", () => {
  for (const name of [
    "Settings",
    `${"a".repeat(47)}-z`,
    "公司",
    "",
    "My new agency",
  ]) {
    assert.equal(isValidOrganizationSlug(organizationSlugFromName(name)), true)
  }
})

test("unrecognized or unselected membership roles fail closed", () => {
  for (const role of [undefined, null, "", "unknown"]) {
    assert.equal(orgRoleHasPermission(role, "orgHome"), false)
    assert.equal(orgRoleHasPermission(role, "membersManage"), false)
  }
})

test("four role permissions match current organization product policy", () => {
  assert.equal(orgRoleHasPermission("owner", "ownershipTransfer"), true)
  for (const role of ["admin", "manager", "member"])
    assert.equal(orgRoleHasPermission(role, "ownershipTransfer"), false)
  assert.equal(orgRoleHasPermission("admin", "orgSettingsEdit"), true)
  assert.equal(orgRoleHasPermission("manager", "orgSettingsEdit"), false)
  assert.equal(orgRoleHasPermission("manager", "invitationsManage"), true)
  assert.equal(orgRoleHasPermission("manager", "membersManageElevated"), false)
  assert.equal(orgRoleHasPermission("member", "invitationsManage"), false)
  assert.equal(orgRoleHasPermission("manager", "billingManage"), false)
  assert.equal(orgRoleHasPermission("member", "billingView"), false)
  assert.equal(resolveOrgProductRole("member, admin"), "admin")
})

test("owner transfer selects exactly two existing memberships", () => {
  assert.deepEqual(
    resolveOwnershipTransfer(memberships, "owner", "member-row"),
    {
      status: "ok",
      actorId: "owner-row",
      targetId: "member-row",
      targetRole: "member",
      targetUserId: "member",
    }
  )
})

test("transfer denies ordinary members, admins, managers, self and cross-tenant targets", () => {
  for (const actor of ["admin", "manager", "member", "outsider"])
    assert.equal(
      resolveOwnershipTransfer(memberships, actor, "owner-row").status,
      "forbidden"
    )
  for (const target of ["owner-row", "foreign-member-id", "missing"])
    assert.equal(
      resolveOwnershipTransfer(memberships, "owner", target).status,
      "invalid_target"
    )
})

test("invitation owner role and expiry safeguards", () => {
  assert.equal(invitationAssignsOwnerRole("member, OWNER"), true)
  assert.equal(invitationAssignsOwnerRole("admin"), false)
  const now = new Date("2026-01-01T00:00:00Z")
  assert.equal(
    isInvitationAcceptable({ status: "pending", expiresAt: now, now }),
    false
  )
  assert.equal(
    isInvitationAcceptable({
      status: "pending",
      expiresAt: "2026-01-02T00:00:00Z",
      now,
    }),
    true
  )
  assert.equal(
    isInvitationAcceptable({
      status: "canceled",
      expiresAt: "2026-01-02T00:00:00Z",
      now,
    }),
    false
  )
})

test("minimal creation becomes a full profile only after required contact and regional data", () => {
  const draft = {
    version: 2,
    basics: { type: "company" },
    contact: { primaryEmail: "" },
    location: { countryCode: "", timezone: "", currencyCode: "" },
  }
  assert.throws(() => mergeSetup(draft, {}))
  const saved = mergeSetup(draft, {
    contact: { primaryEmail: "qa@example.test" },
    location: {
      countryCode: "IN",
      timezone: "Asia/Kolkata",
      currencyCode: "INR",
    },
  })
  assert.equal(saved.basics.type, "company")
  assert.equal(saved.contact.primaryEmail, "qa@example.test")
  assert.equal(saved.location.timezone, "Asia/Kolkata")
})

test("editing visible profile fields keeps existing unrendered data", () => {
  const current = {
    version: 2,
    basics: { type: "agency", tagline: "Before" },
    contact: {
      primaryEmail: "qa@example.test",
      extraEmails: ["other@example.test"],
    },
    location: {
      countryCode: "IN",
      timezone: "Asia/Kolkata",
      currencyCode: "INR",
      geo: { lat: 28, lng: 77 },
    },
    business: { services: ["Design"] },
    workspace: { fiscalYearStartMonth: 4 },
  }
  const saved = mergeSetup(current, {
    basics: { type: "agency", tagline: "After" },
    business: { industry: "Software" },
  })
  assert.equal(saved.basics.tagline, "After")
  assert.deepEqual(saved.contact.extraEmails, ["other@example.test"])
  assert.deepEqual(saved.location.geo, { lat: 28, lng: 77 })
  assert.deepEqual(saved.business.services, ["Design"])
  assert.equal(saved.workspace.fiscalYearStartMonth, 4)
})

const { studioSettingsNavigationItems } = await import(
  "../../../surfaces/studio/src/shared/shell/studio-settings-nav.ts"
)
const { studioOrgRoleAccess } = await import(
  "../../../surfaces/studio/src/shared/org/studio-org-access.ts"
)

test("Studio navigation exposes only the permitted settings destinations for each product role", () => {
  for (const role of ["owner", "admin", "manager", "member"]) {
    const items = studioSettingsNavigationItems({
      slug: "test-org",
      access: studioOrgRoleAccess(role),
      rolePending: false,
      t: (key) => key,
    })
    const hrefs = items.map((i) => i.href)
    assert.equal(new Set(hrefs).size, hrefs.length)
    const paths = new Set(
      hrefs.map((path) => path.replace("/settings/test-org", ""))
    )
    assert.ok(paths.has("/roles"))
    assert.ok(paths.has("/danger"))
    assert.equal(paths.has("/ownership"), role === "owner")
    assert.equal(paths.has("/history"), role === "owner" || role === "admin")
    assert.equal(paths.has("/security"), role === "owner" || role === "admin")
    assert.equal(paths.has("/members"), role !== "member")
    assert.equal(paths.has("/invitations"), role !== "member")
    assert.equal(
      paths.has("/billing/invoices"),
      role === "owner" || role === "admin"
    )
    for (const item of items.filter((i) =>
      i.href.startsWith("/settings/test-org/")
    )) {
      const suffix = item.href.slice("/settings/test-org/".length)
      const path = suffix.startsWith("billing") ? suffix : `(manage)/${suffix}`
      assert.ok(
        existsSync(
          new URL(
            `../../../surfaces/studio/src/app/[lang]/(root)/settings/[org]/${path}/page.tsx`,
            import.meta.url
          )
        ),
        `Missing route: ${item.href}`
      )
    }
  }
})

const { resolveStudioOnboardingMembership } = await import(
  "../../../surfaces/studio/src/shared/onboarding/studio-onboarding.config.ts"
)

test("invitees resume join onboarding, never creator payment", () => {
  for (const role of ["member", "manager", "admin"]) {
    const organizations = [{ id: "joined", slug: "joined-org", role }]
    assert.deepEqual(
      resolveStudioOnboardingMembership({
        organizations,
        createFinished: false,
        join: null,
      }),
      { finished: false, joinPending: true, slug: "joined-org" }
    )
    assert.deepEqual(
      resolveStudioOnboardingMembership({
        organizations,
        createFinished: false,
        join: { organizationId: "joined", finishedAt: new Date() },
      }),
      { finished: true, joinPending: false, slug: "joined-org" }
    )
    assert.deepEqual(
      resolveStudioOnboardingMembership({
        organizations,
        createFinished: false,
        join: { organizationId: "old-org", finishedAt: new Date() },
      }),
      { finished: false, joinPending: true, slug: "joined-org" }
    )
  }
})

test("organization creator still completes plan onboarding, and joined owner retains access", () => {
  const organizations = [{ id: "owned", slug: "owned-org", role: "owner" }]
  assert.deepEqual(
    resolveStudioOnboardingMembership({
      organizations,
      createFinished: false,
      join: null,
    }),
    { finished: false, joinPending: false, slug: "owned-org" }
  )
  assert.deepEqual(
    resolveStudioOnboardingMembership({
      organizations,
      createFinished: true,
      join: null,
    }),
    { finished: true, joinPending: false, slug: "owned-org" }
  )
  assert.deepEqual(
    resolveStudioOnboardingMembership({
      organizations,
      createFinished: false,
      join: { organizationId: "owned", finishedAt: new Date() },
    }),
    { finished: true, joinPending: false, slug: "owned-org" }
  )
  assert.deepEqual(
    resolveStudioOnboardingMembership({
      organizations: [],
      createFinished: true,
      join: { organizationId: "owned", finishedAt: new Date() },
    }),
    { finished: false, joinPending: false, slug: null }
  )
})

test("create wizard slug constraints match server validation", async () => {
  const { createOrganizationFormSchema } = await import(
    "../src/client/components/create/org.create-form.schema.client.ts"
  )
  const slugSchema = createOrganizationFormSchema((key) => key).shape.slug
  for (const slug of [
    ...ORG_RESERVED_SLUGS,
    "a".repeat(49),
    "bad--slug",
    "valid-org",
  ]) {
    assert.equal(
      slugSchema.safeParse(slug).success,
      isValidOrganizationSlug(slug),
      slug
    )
  }
})

test("timezone options contain UTC and the Indian regional default", async () => {
  const { getTimezoneOptions } = await import(
    "../../../features/form/src/utils/form.timezones.ts"
  )
  const options = getTimezoneOptions(new Date("2026-12-25T00:00:00Z"))
  assert.equal(
    options.find((option) => option.value === "Asia/Kolkata")?.minutes,
    330
  )
  assert.equal(options.find((option) => option.value === "UTC")?.minutes, 0)
  assert.equal(
    new Set(options.map((option) => option.value)).size,
    options.length
  )
})
