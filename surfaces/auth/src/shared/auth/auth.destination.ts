import "server-only"

import { defaultSupportedLocales } from "@features/i18n/constants"
import {
  buildLocaleAppPath,
  buildLocaleAppUrl,
} from "@features/i18n/locale-path"
import { serverEnv } from "@packages/t3-env/server"

const localeSegment = defaultSupportedLocales.join("|")
const authEntryPattern = new RegExp(
  `^/(${localeSegment})(?:/|$)(account|organizations|sign-in|continue|welcome|first-login|device|check-email|verify-email|consent|error|unauthorized)(?:/|$)`
)
const authLoopSuffixPattern = /^(?:\/(?:sign-in(?:\/sso)?|continue))?\/?$/
const legacyLocalePattern = new RegExp(`^/(${localeSegment})(/.*)?$`)
const retiredConsolePattern = new RegExp(
  `^/(?:console|(?:${localeSegment})/console)(?:/|$)`,
  "i"
)

function returnToContainsControlCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.codePointAt(0)
    if (code !== undefined && (code <= 0x1f || code === 0x7f)) return true
  }
  return false
}

function returnToContainsParentPathSegment(value: string): boolean {
  const path = value.split("#", 1)[0]?.split("?", 1)[0] ?? value
  if (/(?:^|\/)\.\.(?:\/|$)/.test(path)) return true
  if (/(?:^|\/|%2f|%2F)(?:%2e%2e|%2E%2E)(?:\/|$|%2f|%2F)/i.test(path))
    return true
  if (/(?:^|\/)\.\.(?:%2f|%2F|%5c|%5C)/i.test(path)) return true
  if (
    /(?:%2f|%2F|%5c|%5C)(?:%2e%2e|%2E%2E|\.\.)(?:%2f|%2F|%5c|%5C|$)/i.test(path)
  )
    return true
  return false
}

function resolvedPathContainsParentHop(pathname: string): boolean {
  for (const segment of pathname.split("/")) {
    if (!segment) continue
    if (segment === "..") return true
    if (/%2e%2e/i.test(segment)) return true
    let decoded = segment
    try {
      decoded = decodeURIComponent(segment)
    } catch {
      return true
    }
    if (decoded === ".." || /\.\.(?:\/|\\)/.test(decoded)) return true
  }
  return false
}

function appRootMatches(target: URL, root: URL): boolean {
  const path = root.pathname.replace(/\/$/, "")
  if (target.origin !== root.origin) return false
  if (
    !path ||
    target.pathname === path ||
    target.pathname.startsWith(`${path}/`)
  )
    return true
  // Locale-first scoped UI paths retain the configured app's origin and scope.
  if (/(?:^|\/)(?:auth|studio)$/.test(path)) {
    return defaultSupportedLocales.some((locale) => {
      const prefix = buildLocaleAppPath(path, locale)
      return (
        target.pathname === prefix || target.pathname.startsWith(`${prefix}/`)
      )
    })
  }
  return false
}

function canonicalizeLegacyScopedPath(target: URL, root: URL): void {
  const path = root.pathname.replace(/\/$/, "")
  if (
    target.origin !== root.origin ||
    !/(?:^|\/)(?:auth|studio)$/.test(path) ||
    !target.pathname.startsWith(`${path}/`)
  )
    return
  const legacy = legacyLocalePattern.exec(target.pathname.slice(path.length))
  if (legacy?.[1]) {
    target.pathname = buildLocaleAppPath(path, legacy[1], legacy[2] ?? "")
  }
}

function isAuthLoop(target: URL, auth: URL): boolean {
  if (target.origin !== auth.origin) return false
  return defaultSupportedLocales.some((locale) => {
    const prefix = buildLocaleAppPath(auth.pathname, locale)
    if (!target.pathname.startsWith(prefix)) return false
    return authLoopSuffixPattern.test(target.pathname.slice(prefix.length))
  })
}

/** Restrict post-login destinations to explicitly configured application roots. */
export function getPostSignInDestination(lang: string, value?: string): string {
  const auth = new URL(serverEnv.BETTER_AUTH_URL)
  const development = serverEnv.NODE_ENV !== "production"
  const studio = new URL(
    serverEnv.STUDIO_APP_URL ??
      (development ? "http://localhost:3003" : "/studio"),
    auth.origin
  )
  const web = new URL(
    serverEnv.WEB_APP_URL ??
      serverEnv.APP_PUBLIC_URL ??
      (development ? "http://localhost:3001" : "/"),
    auth.origin
  )
  const allowed = [studio, auth, web]
  const authBase = auth.pathname.replace(/\/$/, "")
  const fallback = buildLocaleAppUrl(studio.toString(), lang)
  if (!value) return fallback
  const trimmed = value.trim()
  if (
    !trimmed ||
    returnToContainsControlCharacter(trimmed) ||
    returnToContainsParentPathSegment(trimmed)
  )
    return fallback
  try {
    const target = new URL(trimmed, auth.origin)
    if (
      target.username ||
      target.password ||
      !["http:", "https:"].includes(target.protocol) ||
      resolvedPathContainsParentHop(target.pathname)
    )
      return fallback
    canonicalizeLegacyScopedPath(target, auth)
    canonicalizeLegacyScopedPath(target, studio)
    const bareAuthEntry = authEntryPattern.exec(target.pathname)
    if (authBase && target.origin === auth.origin && bareAuthEntry?.[1]) {
      const locale = bareAuthEntry[1]
      target.pathname = buildLocaleAppPath(
        authBase,
        locale,
        target.pathname.slice(locale.length + 1)
      )
    }
    if (isAuthLoop(target, auth)) return fallback
    // Retired Console paths are never accepted as post-login destinations.
    if (retiredConsolePattern.test(target.pathname)) return fallback
    const matches = allowed.some((root) => appRootMatches(target, root))
    return matches ? target.toString() : fallback
  } catch {
    return fallback
  }
}

function resolveWebAppRoot(): URL {
  const auth = new URL(serverEnv.BETTER_AUTH_URL)
  const development = serverEnv.NODE_ENV !== "production"
  return new URL(
    serverEnv.WEB_APP_URL ??
      serverEnv.APP_PUBLIC_URL ??
      (development ? "http://localhost:3001" : "/"),
    auth.origin
  )
}

/** Marketing checkout return URLs must stay on the configured web app origin. */
export function isAllowedBillingReturnUrl(value: string): boolean {
  const trimmed = value.trim()
  if (
    !trimmed ||
    returnToContainsControlCharacter(trimmed) ||
    returnToContainsParentPathSegment(trimmed)
  ) {
    return false
  }
  try {
    const target = new URL(trimmed)
    if (
      target.username ||
      target.password ||
      !["http:", "https:"].includes(target.protocol) ||
      resolvedPathContainsParentHop(target.pathname)
    ) {
      return false
    }
    return appRootMatches(target, resolveWebAppRoot())
  } catch {
    return false
  }
}
