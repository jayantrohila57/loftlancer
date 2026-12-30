import "server-only"

import { redirectToExternalDestination } from "@features/i18n/redirect-external"
import { parseSetCookie } from "next/dist/compiled/@edge-runtime/cookies"
import { cookies, headers } from "next/headers"
// biome-ignore lint/style/noRestrictedImports: the backend redirect already includes its locale, so applying locale routing again changes the destination.
import { notFound, redirect } from "next/navigation"
import { serverEnv } from "@/shared/config/studio.server-env"
import type { StudioActionWire } from "./studio-action-wire"
import { decodeStudioActionValue } from "./studio-action-wire"

type ActionResponse =
  | { readonly kind: "result"; readonly value: StudioActionWire }
  | {
      readonly kind: "redirect"
      readonly destination: string
      readonly redirectType: "push" | "replace"
    }
  | { readonly kind: "error"; readonly message: string }

function apiOrigin() {
  const configured = process.env.LOFTLANCER_API_ORIGIN
  if (!configured && process.env.NODE_ENV === "production")
    throw new Error("Studio API origin is not configured.")
  const url = new URL(configured ?? "http://127.0.0.1:3010")
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Invalid Studio API origin.")
  return url.origin
}

// Called only from the authenticated framework Server Action or the existing
// server-rendered checkout callback. Browser input cannot set the API host,
// trusted Origin, Cookie, or the action route; these are server configuration.
export async function requestStudioAction<Result>(
  action: string,
  input: unknown,
  options?: { readonly allowReadOnlyCookies?: boolean }
): Promise<Result> {
  const origin = new URL(serverEnv.STUDIO_APP_URL ?? serverEnv.APP_PUBLIC_URL)
    .origin
  const requestHeaders = await headers()
  const response = await fetch(
    new URL(`/studio/api/actions/${action}`, apiOrigin()),
    {
      method: "POST",
      cache: "no-store",
      redirect: "manual",
      headers: {
        origin,
        cookie: requestHeaders.get("cookie") ?? "",
        "content-type": "application/json",
      },
      body: JSON.stringify(input),
    }
  )

  // Keep the original action's cookie semantics, including Better Auth session
  // refresh/setActiveOrganization and Studio's last-organization cookie.
  for (const value of response.headers.getSetCookie()) {
    const cookie = parseSetCookie(value)
    if (!cookie) continue
    try {
      ;(await cookies()).set(cookie)
    } catch (error) {
      // Existing checkout-success RSC initiates its completion on page load;
      // Next only allows cookie mutation in a Server Action or Route Handler.
      if (!options?.allowReadOnlyCookies) throw error
    }
  }

  const payload = (await response.json()) as ActionResponse
  if (payload.kind === "redirect") {
    const target = payload.destination
    if (target.startsWith("/") && !target.startsWith("//")) {
      const root = new URL(
        serverEnv.STUDIO_APP_URL ?? serverEnv.APP_PUBLIC_URL
      ).pathname.replace(/\/$/, "")
      const destination =
        root && !target.startsWith(`${root}/`) ? `${root}${target}` : target
      redirect(destination, payload.redirectType)
    }
    return redirectToExternalDestination(target)
  }
  if (response.status === 404) notFound()
  if (!response.ok || payload.kind !== "result")
    throw new Error(
      payload.kind === "error" ? payload.message : "Studio action unavailable."
    )
  return decodeStudioActionValue(payload.value) as Result
}
