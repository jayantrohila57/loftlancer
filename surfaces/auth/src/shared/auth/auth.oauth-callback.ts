import { defaultAppLocale } from "@features/i18n/constants"
import { buildLocaleAppUrl } from "@features/i18n/locale-path"
import { serverEnv } from "@packages/t3-env/server"

const stateErrors = new Set([
  "state_expired",
  "state_invalid",
  "state_not_found",
  "state_mismatch",
  "state_security_mismatch",
])

const oauthCallbackSuffixes = [
  "/api/auth/callback/github",
  "/api/auth/callback/google",
] as const

/** Preserve the auth response and cookies while routing unrecoverable OAuth state errors to sign-in. */
export function oauthStateErrorResponse(
  request: Request,
  response: Response
): Response {
  const requestUrl = new URL(request.url)
  if (
    !oauthCallbackSuffixes.some((suffix) =>
      requestUrl.pathname.endsWith(suffix)
    ) ||
    response.status !== 302
  ) {
    return response
  }
  const location = response.headers.get("location")
  if (!location) return response
  let errorUrl: URL
  try {
    errorUrl = new URL(location, requestUrl.origin)
  } catch {
    return response
  }
  const error = errorUrl.searchParams.get("error")
  const authApp = new URL(serverEnv.BETTER_AUTH_URL)
  const appBase = authApp.pathname.replace(/\/$/, "")
  if (
    errorUrl.origin !== authApp.origin ||
    errorUrl.pathname !== `${appBase}/api/auth/error` ||
    !error ||
    !stateErrors.has(error)
  ) {
    return response
  }
  const target = new URL(
    buildLocaleAppUrl(authApp.toString(), defaultAppLocale, "/sign-in")
  )
  target.searchParams.set("error", error)
  const headers = new Headers(response.headers)
  headers.set("location", target.toString())
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/** @deprecated Use `oauthStateErrorResponse`. */
export const githubStateErrorResponse = oauthStateErrorResponse
