import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

const sessionTokenName = "__Secure-better-auth.session_token"
const legacyAuthCookieName =
  /^__Secure-better-auth\.(?:session_token|dont_remember|(?:session_data|account_data)(?:\.\d{1,3})?)$/

/**
 * The former subdomain deployment set Domain-scoped cookies. The monolith's
 * cookies have the same names but are host-only. Browsers can send both and
 * different auth parsers select different duplicates. Expire only the old
 * Domain scope and let the browser repeat the safe read with its host cookie.
 * Never select a cookie value based on order or bypass Better Auth validation.
 */
export function legacyAuthCookieCleanup(
  request: NextRequest,
  authAppUrl: string | undefined,
  sharedCookieDomain: string | undefined
): NextResponse | undefined {
  if (request.method !== "GET" || sharedCookieDomain || !authAppUrl) return
  let authUrl: URL
  try {
    authUrl = new URL(authAppUrl)
  } catch {
    return
  }
  if (
    authUrl.protocol !== "https:" ||
    authUrl.pathname.replace(/\/$/, "") !== "/auth" ||
    request.nextUrl.origin !== authUrl.origin
  ) {
    return
  }
  const pathname = request.nextUrl.pathname
  // No redirect on auth mutations, OAuth callbacks, or arbitrary API reads.
  const sessionRead = pathname === "/auth/api/auth/get-session"
  const documentRead =
    request.headers.get("sec-fetch-mode") === "navigate" &&
    !/^\/(?:auth\/|studio\/)?api(?:\/|$)/.test(pathname)
  if (!sessionRead && !documentRead) return

  const cookieNames = (request.headers.get("cookie") ?? "")
    .split(";")
    .filter((entry) => entry.includes("="))
    .map((entry) => entry.slice(0, entry.indexOf("=")).trim())
  if (cookieNames.filter((name) => name === sessionTokenName).length < 2) return

  const response = NextResponse.redirect(request.nextUrl, 307)
  response.headers.set("Cache-Control", "private, no-store")
  for (const name of new Set(
    cookieNames.filter((name) => legacyAuthCookieName.test(name))
  )) {
    response.cookies.set(name, "", {
      domain: authUrl.hostname,
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "lax",
      maxAge: 0,
    })
  }
  return response
}
