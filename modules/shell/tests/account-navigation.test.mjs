import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import test from "node:test"
import { fileURLToPath } from "node:url"

// The app bundler resolves extensionless workspace TypeScript imports.
// Run these tests against the real registries using the same resolution convention.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (error) {
      // Auth resolves icons from its app-level dependency; use the same locked version.
      if (
        error.code === "ERR_MODULE_NOT_FOUND" &&
        specifier === "lucide-react"
      ) {
        return nextResolve(specifier, {
          ...context,
          parentURL: import.meta.url,
        })
      }
      if (
        error.code === "ERR_MODULE_NOT_FOUND" &&
        specifier.startsWith(".") &&
        !specifier.endsWith(".ts")
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      throw error
    }
  },
})

const { accountSidebarNavGroups, accountBreadcrumbItems } = await import(
  "../src/utils/config/shell.account-nav.config.ts"
)
const { accountSectionTabs } = await import(
  "../src/utils/config/shell.account-section-tabs.client.ts"
)
const { accountHubDestinationDescription } = await import(
  "../src/utils/config/shell.account-hub.config.ts"
)
const { isShellSidebarSubItemActive } = await import(
  "../../../features/shell/src/utils/shell-nav.utils.ts"
)
const { collectAuthAppLocaleFreePagePaths } = await import(
  "../../../surfaces/auth/src/shared/shell/auth-app-page-routes.ts"
)

const t = (key) => key
const groups = accountSidebarNavGroups(t)
const items = groups.flatMap((group) => group.items)
const destinations = items.flatMap((item) =>
  item.subItems?.length ? item.subItems : [{ href: item.href }]
)
const hrefs = destinations.map((destination) => destination.href)
const tabs = accountSectionTabs(t)

test("navigation includes every account page once, excluding dynamic ticket detail", () => {
  assert.equal(new Set(hrefs).size, hrefs.length)
  const root = fileURLToPath(new URL("../../../", import.meta.url))
  const pages = collectAuthAppLocaleFreePagePaths(root)
  const accountPages = [...pages].filter(
    (href) => href.startsWith("/account") && !href.includes("[")
  )
  assert.deepEqual([...hrefs].sort(), accountPages.sort())
  assert.ok(pages.has("/account/help-support/support-tickets/[ticketId]"))
})

test("personal, security/activity, personalization and support remain distinct", () => {
  assert.deepEqual(
    groups.map((group) => group.label),
    ["account", "securityAndActivity", "personalization", "helpAndSupport"]
  )
  assert.deepEqual(
    tabs.activity.map((tab) => tab.value),
    ["user-activity", "activity", "data-management"]
  )
  assert.ok(
    tabs.security.every(
      (tab) => !tabs.activity.some((activity) => activity.href === tab.href)
    )
  )
  for (const href of ["/account/profile", "/account/notifications"]) {
    assert.equal(items.find((item) => item.href === href).subItems, undefined)
  }
})

test("deep activity routes select only the correct leaf, even with overlapping prefixes", () => {
  for (const href of hrefs) {
    const active = destinations.filter((destination) =>
      isShellSidebarSubItemActive(
        `/en-in${href}`,
        destination.href,
        destinations
      )
    )
    assert.deepEqual(
      active.map((destination) => destination.href),
      [href]
    )
  }
  assert.equal(
    accountHubDestinationDescription(
      t,
      "/account/security/user-activity/data-management"
    ),
    "activityManagementSummary"
  )
})

test("breadcrumbs follow activity grouping without exposing the old security nesting", () => {
  assert.deepEqual(
    accountBreadcrumbItems(
      "/account/security/user-activity/data-management",
      t
    ),
    [
      { href: "/account", label: "account" },
      { href: "/account/security/user-activity", label: "activity" },
      {
        href: "/account/security/user-activity/data-management",
        label: "dataManagement",
      },
    ]
  )
  assert.deepEqual(
    accountBreadcrumbItems("/account/security/sessions", t).map(
      (item) => item.label
    ),
    ["account", "security", "sessions"]
  )
})

test("security and privacy command actions use the same group identities as navigation", async () => {
  const { defineSessionsCommandActions } = await import(
    "../../sessions/src/utils/config/sessions.config.command-actions.ts"
  )
  const { defineConnectedAccountsCommandActions } = await import(
    "../../connected-accounts/src/utils/config/connected-accounts.config.command-actions.ts"
  )
  const { defineDeviceAuthorizationCommandActions } = await import(
    "../../device-authorization/src/utils/config/device-authorization.config.command-actions.ts"
  )
  const { defineAccountDeletionCommandActions } = await import(
    "../../security/src/utils/config/security.config.command-actions.ts"
  )
  const actions = [
    ...defineSessionsCommandActions(t),
    ...defineConnectedAccountsCommandActions(t),
    ...defineDeviceAuthorizationCommandActions(t),
    ...defineAccountDeletionCommandActions(t),
  ]
  for (const action of actions) {
    const navGroup = groups.find((group) => group.id === action.groupId)
    assert.equal(navGroup?.label, action.groupLabel)
  }
  assert.equal(
    actions.filter((action) => action.groupId === "security-and-activity")
      .length,
    3
  )
  assert.equal(
    actions.filter((action) => action.groupId === "account").length,
    1
  )
})

test("every account destination has a useful registered description", () => {
  for (const href of hrefs) {
    const description = accountHubDestinationDescription(t, href)
    assert.notEqual(description, "featureNotAvailable", href)
  }
  assert.equal(
    accountHubDestinationDescription(
      t,
      "/account/privacy-data/account-deletion"
    ),
    "deleteAccountPageDescription"
  )
  assert.equal(
    accountHubDestinationDescription(t, "/account/security/connected-accounts"),
    "providersSummary"
  )
})

test("ticket details use a readable breadcrumb rather than exposing the ID as a label", () => {
  const href = "/account/help-support/support-tickets/example-ticket"
  assert.deepEqual(accountBreadcrumbItems(href, t), [
    { href: "/account", label: "account" },
    { href: "/account/help-support/support-tickets", label: "supportTickets" },
    { href, label: "details" },
  ])
})

test("single-purpose account sections do not repeat the current page heading or description", async () => {
  const { accountFrameHeaderVisibility } = await import(
    "../src/utils/shell.account-page-identity.utils.ts"
  )
  const page = {
    title: "Data management",
    description: "Manage activity history.",
  }
  assert.deepEqual(
    accountFrameHeaderVisibility(page, {
      title: "Data Management",
      description: "Manage recorded activity",
    }),
    { showTitle: false, showDescription: false }
  )
  assert.deepEqual(
    accountFrameHeaderVisibility(page, {
      title: "History retention",
      description: "Manage activity history",
    }),
    { showTitle: true, showDescription: false }
  )
  assert.deepEqual(accountFrameHeaderVisibility(null, page), {
    showTitle: true,
    showDescription: true,
  })
})

test("navigation-only actions enrich aliases instead of duplicating page entries", async () => {
  const { mergeAuthNavigationAliases } = await import(
    "../../../surfaces/auth/src/shared/shell/auth-command-aliases.ts"
  )
  const href = "/account/privacy-data/account-deletion"
  const items = [{ href, label: "Account deletion", keywords: ["privacy"] }]
  const aliases = [
    {
      handler: { kind: "href", href },
      label: "Delete account",
      keywords: ["gdpr", "privacy"],
    },
  ]
  const result = mergeAuthNavigationAliases(items, aliases)
  assert.equal(result.length, 1)
  assert.deepEqual(result[0].keywords, ["privacy", "Delete account", "gdpr"])
  assert.deepEqual(items[0].keywords, ["privacy"])
})
