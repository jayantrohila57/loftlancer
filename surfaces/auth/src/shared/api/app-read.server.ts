import "server-only"

import { headers } from "next/headers"

/** Only the unified frontend delegates server reads to the dedicated API. */
export function usesUnifiedAppApi() {
  return process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
}

export async function readAppApi<T>(
  operation: string,
  query?: Readonly<Record<string, string>>
): Promise<T> {
  const origin = process.env.LOFTLANCER_API_ORIGIN
  if (!origin) throw new Error("LOFTLANCER_API_ORIGIN is required.")
  const url = new URL("/auth/api/app-read", origin)
  url.searchParams.set("operation", operation)
  for (const [key, value] of Object.entries(query ?? {})) {
    url.searchParams.set(key, value)
  }
  const requestHeaders = await headers()
  const cookie = requestHeaders.get("cookie")
  const response = await fetch(url, {
    headers: cookie ? { cookie } : {},
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok)
    throw new Error(`Application API read failed (${response.status}).`)
  return (await response.json()) as T
}

/** Send sensitive consent inputs in a body rather than an access-log URL. */
export async function postAppApi<T>(
  operation: string,
  body: Record<string, unknown>
): Promise<T> {
  const apiOrigin = process.env.LOFTLANCER_API_ORIGIN
  const authUrl = process.env.BETTER_AUTH_URL
  if (!apiOrigin || !authUrl)
    throw new Error("Application API origin is unavailable.")
  const requestHeaders = await headers()
  const cookie = requestHeaders.get("cookie")
  const response = await fetch(new URL("/auth/api/app-read", apiOrigin), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: new URL(authUrl).origin,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify({ operation, ...body }),
    cache: "no-store",
    redirect: "error",
  })
  if (!response.ok)
    throw new Error(`Application API request failed (${response.status}).`)
  return (await response.json()) as T
}
