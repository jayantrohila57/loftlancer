export const sessionsRoutes = {
  list: {
    method: "POST" as const,
    path: "/openapi/security/sessions/list" as const,
    summary: "List active sessions",
    description:
      "Returns active session metadata and opaque identifiers, without session credentials.",
    tags: ["Sessions"],
  },
  revoke: {
    method: "POST" as const,
    path: "/openapi/security/sessions/revoke" as const,
    summary: "Revoke another active session",
    description:
      "Revokes a different active session belonging to the signed-in account by its opaque session ID. The current session is protected.",
    tags: ["Sessions"],
  },
}
