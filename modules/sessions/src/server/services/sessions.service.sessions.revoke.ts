import { getAuth } from "@packages/better-auth"
import { ORPCError } from "@packages/orpc/server"
import { findOwnedActiveSessionToken } from "../repositories/sessions.repository.sessions.list"

export async function revokeOwnedSession(input: {
  readonly userId: string
  readonly currentSessionId: string
  readonly targetSessionId: string
  readonly headers: Headers
  readonly responseHeaders: Headers
}) {
  if (input.targetSessionId === input.currentSessionId)
    throw new ORPCError("FORBIDDEN", {
      message: "Use sign out for the current session.",
    })
  const target = await findOwnedActiveSessionToken(
    input.userId,
    input.targetSessionId
  )
  if (target.kind === "unavailable")
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Session service unavailable.",
    })
  if (target.kind === "missing")
    throw new ORPCError("NOT_FOUND", { message: "Session not found." })
  // Use the native Better Auth revoke API. It revalidates ownership, handles
  // secondary storage and invokes the existing session deletion/audit hooks.
  const result = await getAuth().api.revokeSession({
    headers: input.headers,
    body: { token: target.token },
    returnHeaders: true,
  })
  for (const cookie of result.headers.getSetCookie())
    input.responseHeaders.append("set-cookie", cookie)
  if (result.response.status !== true)
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Could not revoke session.",
    })
  return { status: true as const }
}
