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
  "../../../apps/auth/src/shared/shell/auth-app-page-routes.ts"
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
