import { buildLocaleAppUrl } from "@features/i18n/locale-path"
import { clientEnv } from "@packages/t3-env/client"

const authLocales = ["en-us", "en-in", "es-es"] as const
const localePattern = authLocales.join("|")

const authPublicPathPattern = new RegExp(
  `^/(?:${localePattern})(?:/auth)?(?:/(?:sign-in(?:/sso)?|check-email|verify-email|error|unauthorized|continue|welcome|first-login|consent|device)(?:/|$)|/?$)`
)

function stripAuthAppBasePath(pathname: string): string {
  try {
    const basePath = new URL(
      clientEnv.NEXT_PUBLIC_AUTH_APP_URL
    ).pathname.replace(/\/$/, "")
    if (basePath && pathname === basePath) {
      return "/"
    }
    if (basePath && pathname.startsWith(`${basePath}/`)) {
      return pathname.slice(basePath.length)
    }
  } catch {
    // Fall through with the original pathname when env is not a valid URL.
  }
  return pathname
}

/** Paths where a missing session is expected and must not trigger a client redirect. */
export function isAuthPublicPathname(pathname: string): boolean {
  return authPublicPathPattern.test(stripAuthAppBasePath(pathname))
}

/** Localized home for the app the user signed out from (web, studio, console, or auth entry). */
export function buildAfterSignOutLocation(input: { locale: string }): string {
  const base = clientEnv.NEXT_PUBLIC_AUTH_APP_URL.replace(/\/$/, "")
  if (typeof window !== "undefined") {
    try {
      const authOrigin = new URL(base).origin
      if (window.location.origin !== authOrigin) {
        return `/${input.locale}`
      }
    } catch {
      // Fall through to the auth app entry.
    }
  }
  return buildLocaleAppUrl(base, input.locale)
}

export function buildAuthSignInLocation(input: {
  locale: string
  returnTo?: string
}): string {
  const base = clientEnv.NEXT_PUBLIC_AUTH_APP_URL.replace(/\/$/, "")
  const url = new URL(buildLocaleAppUrl(base, input.locale, "/sign-in"))
  const returnTo =
    input.returnTo ??
    (typeof window !== "undefined" ? window.location.href : undefined)
  if (returnTo) {
    url.searchParams.set("returnTo", returnTo)
  }
  return url.toString()
}
