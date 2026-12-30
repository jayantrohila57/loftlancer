import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { studioLegacyRedirectResponse } from "@/shared/org/studio-legacy-redirects"
import {
  AUTH_RETURN_TO_HEADER,
  chooseLocale,
  readSurface,
  SURFACE_HEADER,
} from "./i18n/surface"

export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const { surface, base, remainder, locale } = readSurface(pathname)
  // Preserve the existing namespace routes for the dedicated backend; no UI
  // redirection for API requests, static assets or framework resources.
  if (remainder === "/api" || remainder.startsWith("/api/")) {
    return NextResponse.next()
  }
  if (surface === "studio") {
    const legacy = studioLegacyRedirectResponse(request)
    if (legacy) return legacy
  }
  if (!locale) {
    const selected = chooseLocale(
      request.cookies.get("NEXT_LOCALE")?.value,
      request.headers.get("accept-language")
    )
    const url = request.nextUrl.clone()
    url.pathname = `${base}/${selected}${remainder === "/" ? "" : remainder}`
    return NextResponse.redirect(url)
  }

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(SURFACE_HEADER, surface)
  requestHeaders.set("X-NEXT-INTL-LOCALE", locale)
  requestHeaders.delete(AUTH_RETURN_TO_HEADER)
  if (surface === "auth" && /^\/[^/]+\/account(?:\/|$)/.test(remainder)) {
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
