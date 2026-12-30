// Next.js replaces this build-time value in client bundles.
declare const process: { readonly env: { readonly NODE_ENV?: string } }

/** Public, fixed marketing pages only. Never infer safety from a path prefix. */
const PUBLIC_ORIGIN = "https://loftlancer.com"
const PUBLIC_LOCALES = new Set(["en-us", "en-in", "es-es"])
const PUBLIC_PAGES = new Set([
  "",
  "about",
  "accessibility",
  "blog",
  "company/customer-stories",
  "company/partnerships",
  "faq",
  "help",
  "legal/acceptable-use",
  "legal/cookies",
  "legal/disclaimer",
  "legal/licenses",
  "legal/overview",
  "legal/privacy",
  "legal/refund",
  "legal/security",
  "legal/subprocessors",
  "legal/terms",
  "pricing",
  "product/api",
  "product/client-validation",
  "product/integrations",
  "product/planning-workspace",
  "product/scope-insights",
  "product/team-collaboration",
  "sitemap",
  "status",
  "status/history",
  "whats-new",
])

/** Drop unknown/private URLs and return only the canonical origin and fixed path. */
export function sanitizePublicTelemetryUrl(value: string): string | null {
  try {
    const url = new URL(value, PUBLIC_ORIGIN)
    if (url.origin !== PUBLIC_ORIGIN || url.username || url.password)
      return null
    const [locale, ...rest] = url.pathname.slice(1).split("/")
    if (
      !locale ||
      !PUBLIC_LOCALES.has(locale) ||
      !PUBLIC_PAGES.has(rest.join("/"))
    )
      return null
    return `${PUBLIC_ORIGIN}${url.pathname}`
  } catch {
    return null
  }
}

/** Referrers are reported independently by telemetry scripts; refuse unsafe ones. */
export function isSafeTelemetryReferrer(value: string): boolean {
  if (!value) return true
  try {
    const url = new URL(value)
    if (url.username || url.password || url.search || url.hash) return false
    if (url.origin === PUBLIC_ORIGIN)
      return sanitizePublicTelemetryUrl(value) !== null
    return ["http:", "https:"].includes(url.protocol) && url.pathname === "/"
  } catch {
    return false
  }
}

/** Re-read the choice for every event, including events queued after withdrawal. */
export function browserAllowsPublicTelemetry(): boolean {
  if (process.env.NODE_ENV !== "production" || typeof window === "undefined")
    return false
  const choices = document.cookie
    .split(";")
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("loftlancer_analytics_consent="))
  const consent =
    choices.length === 1 &&
    choices[0] === "loftlancer_analytics_consent=granted"
  return (
    consent &&
    window.location.origin === PUBLIC_ORIGIN &&
    sanitizePublicTelemetryUrl(window.location.href) !== null &&
    isSafeTelemetryReferrer(document.referrer)
  )
}
