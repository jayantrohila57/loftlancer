import "server-only"

import "./auth.bootstrap"

import { getAuth, getSessionCookie } from "@packages/better-auth"
import { headers } from "next/headers"
import { connection } from "next/server"
import { cache } from "react"
import { readAppApi, usesUnifiedAppApi } from "../api/app-read.server"
import { toSurfaceSession } from "./surface-session.dto"

/** Verify the request against Better Auth, then expose only necessary server identity. */
export const readSurfaceSession = cache(async () => {
  // Session expiry uses a real clock; never evaluate the auth check during prerender.
  await connection()
  const requestHeaders = await headers()
  if (usesUnifiedAppApi()) {
    if (!requestHeaders.get("cookie")) return null
    return toSurfaceSession(await readAppApi<unknown>("session"))
  }
  if (!getSessionCookie(requestHeaders)) return null
  const session = await getAuth().api.getSession({ headers: requestHeaders })
  return toSurfaceSession(session)
})
