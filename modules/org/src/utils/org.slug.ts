export const ORG_SLUG_MAX_LENGTH = 48
export const ORG_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const ORG_RESERVED_SLUGS = [
  "onboarding",
  "organizations",
  "invite",
  "settings",
  "api",
  "favicon",
] as const

export function isReservedOrganizationSlug(slug: string): boolean {
  return (ORG_RESERVED_SLUGS as readonly string[]).includes(
    slug.trim().toLowerCase()
  )
}

export function isValidOrganizationSlug(slug: string): boolean {
  return (
    slug.length <= ORG_SLUG_MAX_LENGTH &&
    ORG_SLUG_PATTERN.test(slug) &&
    !isReservedOrganizationSlug(slug)
  )
}

/** Derive a Better Auth organization slug from a display name. */
export function organizationSlugFromName(name: string): string {
  const base = name.trim().toLowerCase()
  if (!base) {
    return `org-${crypto.randomUUID().slice(0, 8)}`
  }
  const slug = base
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, ORG_SLUG_MAX_LENGTH)
    .replace(/-+$/g, "")
  return isValidOrganizationSlug(slug)
    ? slug
    : `org-${crypto.randomUUID().slice(0, 8)}`
}
