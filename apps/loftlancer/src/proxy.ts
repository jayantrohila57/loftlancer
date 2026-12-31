import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { studioLegacyRedirectResponse } from "@/shared/org/studio-legacy-redirects"
import { legacyAuthCookieCleanup } from "./i18n/legacy-auth-cookies"
import {
  AUTH_RETURN_TO_HEADER,
  chooseLocale,
  readSurface,
  SURFACE_HEADER,
} from "./i18n/surface"

export default function proxy(request: NextRequest) {
  const cookieCleanup = legacyAuthCookieCleanup(
    request,
    process.env.BETTER_AUTH_URL,
    process.env.BETTER_AUTH_COOKIE_DOMAIN
  )
  if (cookieCleanup) return cookieCleanup

  const { pathname, search } = request.nextUrl
  const { surface, base, remainder, locale, legacy } = readSurface(pathname)
  // Preserve the existing namespace routes for local API handlers; no UI
  // redirection for API requests, static assets or framework resources.
  if (!locale && (remainder === "/api" || remainder.startsWith("/api/"))) {
    return NextResponse.next()
  }
  if (surface === "studio") {
    const legacyResponse = studioLegacyRedirectResponse(request)
    if (legacyResponse) return legacyResponse
  }
  if (!locale || legacy) {
    const selected =
      locale ??
      chooseLocale(
        request.cookies.get("NEXT_LOCALE")?.value,
        request.headers.get("accept-language")
      )
    const url = request.nextUrl.clone()
    url.pathname = `/${selected}${base}${remainder === "/" ? "" : remainder}`
    return NextResponse.redirect(url, legacy ? 308 : 307)
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(SURFACE_HEADER, surface)
  requestHeaders.set("X-NEXT-INTL-LOCALE", locale)
  requestHeaders.delete(AUTH_RETURN_TO_HEADER)
  if (surface === "auth" && /^\/account(?:\/|$)/.test(remainder)) {
    requestHeaders.set(AUTH_RETURN_TO_HEADER, `${pathname}${search}`)
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.cookies.set("NEXT_LOCALE", locale, {
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  })
  return response
}

export const config = {
  matcher: [
    "/",
    "/(en-us|en-in|es-es)/:path*",
    "/auth/(en-us|en-in|es-es)/:path*",
    "/studio/(en-us|en-in|es-es)/:path*",
    "/((?!_next|_vercel|.*\\..*).*)",
  ],
}
