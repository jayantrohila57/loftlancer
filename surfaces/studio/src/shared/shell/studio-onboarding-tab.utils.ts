import { stripLeadingLocaleFromPathname } from "@features/i18n/pathname"
import type { ShellSectionTabItem } from "@features/shell"
import { readPathSegments } from "@/shared/org/studio-org.paths"

const ONBOARDING_CREATE_PATHS = new Set([
  "/onboarding",
  "/onboarding/organization",
  "/onboarding/plan",
  "/onboarding/invite",
])

export function resolveStudioOnboardingSectionTabValue(
  pathname: string,
  tabs: readonly ShellSectionTabItem[]
): string {
  const routePath = stripLeadingLocaleFromPathname(
    `/${readPathSegments(pathname).join("/")}`
  )

  if (
    routePath === "/onboarding/invites" ||
    routePath.startsWith("/onboarding/invites/")
  ) {
    return "invitations"
  }

  if (ONBOARDING_CREATE_PATHS.has(routePath)) {
    return "create"
  }

  return tabs[0]?.value ?? "create"
}
