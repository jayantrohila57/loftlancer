import { serverEnv } from "@packages/t3-env/server"

/** Browser origins explicitly configured for the auth service and its apps. */
export function getTrustedAuthOrigins(): string[] {
  return [
    ...new Set(
      [
        serverEnv.BETTER_AUTH_URL,
        getWebPreviewAuthOrigin(),
        serverEnv.WEB_APP_URL ??
          (serverEnv.NODE_ENV === "development"
            ? "http://localhost:3001"
            : undefined),
        serverEnv.STUDIO_APP_URL ??
          (serverEnv.NODE_ENV === "development"
            ? "http://localhost:3003"
            : undefined),
        serverEnv.CONSOLE_APP_URL ??
          (serverEnv.NODE_ENV === "development"
            ? "http://localhost:3004"
            : undefined),
      ]
        .filter((url): url is string => Boolean(url))
        .map((url) => new URL(url).origin)
    ),
  ]
}

/** Enable shared cookies only for explicitly configured HTTPS app domains. */
export function getAuthCookieDomain(): string | undefined {
  const domain = serverEnv.BETTER_AUTH_COOKIE_DOMAIN?.replace(
    /^\./,
    ""
  ).toLowerCase()
  if (!domain) return undefined
  const auth = new URL(serverEnv.BETTER_AUTH_URL)
  const web = new URL(serverEnv.WEB_APP_URL ?? serverEnv.APP_PUBLIC_URL)
  if (
    serverEnv.NODE_ENV !== "production" ||
    auth.protocol !== "https:" ||
    web.protocol !== "https:" ||
    auth.hostname !== `auth.${domain}` ||
    web.hostname !== domain ||
    domain.split(".").length < 2
  ) {
    throw new Error(
      "BETTER_AUTH_COOKIE_DOMAIN must match the HTTPS web and auth deployment domains"
    )
  }
  return domain
}

function getWebPreviewAuthOrigin(): string | undefined {
  if (!serverEnv.WEB_PREVIEW_APP_URL) return undefined
  const domain = getAuthCookieDomain()
  const preview = new URL(serverEnv.WEB_PREVIEW_APP_URL)
  if (
    !domain ||
    preview.protocol !== "https:" ||
    preview.hostname !== `web.${domain}`
  ) {
    throw new Error(
      "WEB_PREVIEW_APP_URL must be the explicitly configured HTTPS web subdomain"
    )
  }
  return preview.origin
}
