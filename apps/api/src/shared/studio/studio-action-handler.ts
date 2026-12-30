import "server-only"
import "@/shared/auth/auth.bootstrap"

import {
  getAuth,
  getSessionCookie,
  getTrustedAuthOrigins,
} from "@packages/better-auth"
import { ORPCError } from "@packages/orpc/server"
import { encodeStudioActionValue } from "@studio/shared/actions/studio-action-wire"
import {
  getAccessFallbackHTTPStatus,
  isHTTPAccessFallbackError,
} from "next/dist/client/components/http-access-fallback/http-access-fallback"
import {
  getRedirectTypeFromError,
  getURLFromRedirectError,
} from "next/dist/client/components/redirect"
import { isRedirectError } from "next/dist/client/components/redirect-error"
import { z } from "zod"

const maxBodyBytes = 64 * 1024
const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  })
const rejected = (message: string, status: number) =>
  json({ kind: "error", message }, status)

async function readActionBody(request: Request): Promise<unknown> {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    throw new Error("Invalid content type.")
  const length = request.headers.get("content-length")
  if (length && Number(length) > maxBodyBytes)
    throw new Error("Request too large.")
  const reader = request.body?.getReader()
  if (!reader) throw new Error("Invalid request body.")
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let size = 0
  let raw = ""
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.byteLength
      if (size > maxBodyBytes) throw new Error("Request too large.")
      raw += decoder.decode(chunk.value, { stream: true })
    }
    raw += decoder.decode()
    return JSON.parse(raw) as unknown
  } finally {
    await reader.cancel().catch(() => {})
  }
}

export const studioActionLang = z.enum(["en-us", "en-in", "es-es"])
export const studioActionId = z.string().min(1).max(256)
export const studioActionScope = z
  .object({
    lang: studioActionLang,
    slug: z.string().min(1).max(48),
    organizationId: studioActionId,
  })
  .strict()
export const studioActionLocale = z.object({ lang: studioActionLang }).strict()

const safeMessages = new Set([
  "Organization mismatch.",
  "Database unavailable",
  "You do not have permission to manage billing.",
  "No free plan setup is pending.",
  "Payment method setup has not completed.",
  "Accepted invitation not found",
  "Organization membership required",
])

// Each route provides its own explicit schema and canonical handler. There is
// no dynamic method lookup or caller-supplied tenant/user context.
export function defineStudioAction<Schema extends z.ZodType>(
  schema: Schema,
  execute: (input: z.output<Schema>) => Promise<unknown>
) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin")
    if (!origin || !getTrustedAuthOrigins().includes(origin))
      return rejected("Untrusted origin.", 403)

    try {
      const session = getSessionCookie(request.headers)
        ? await getAuth().api.getSession({ headers: request.headers })
        : null
      if (!session?.user || !session.session)
        return rejected("Unauthorized.", 401)

      let input: unknown
      try {
        input = await readActionBody(request)
      } catch {
        return rejected("Invalid request.", 400)
      }
      const parsed = schema.safeParse(input)
      if (!parsed.success) return rejected("Invalid request.", 400)

      return json({
        kind: "result",
        value: encodeStudioActionValue(await execute(parsed.data)),
      })
    } catch (error) {
      if (isRedirectError(error))
        return json({
          kind: "redirect",
          destination: getURLFromRedirectError(error),
          redirectType: getRedirectTypeFromError(error),
        })
      if (isHTTPAccessFallbackError(error))
        return rejected(
          "Organization unavailable.",
          getAccessFallbackHTTPStatus(error)
        )
      if (error instanceof ORPCError) {
        const status =
          error.status >= 400 && error.status <= 599 ? error.status : 500
        return rejected(
          status < 500 ? error.message : "Studio action unavailable.",
          status
        )
      }
      if (error instanceof Error && safeMessages.has(error.message))
        return rejected(error.message, 400)
      return rejected("Studio action unavailable.", 500)
    }
  }
}
