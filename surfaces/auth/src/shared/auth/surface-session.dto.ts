/**
 * Minimal verified identity consumed by server-rendered Auth/Studio surfaces.
 * Never forward Better Auth's opaque session token or full account object.
 */
export type SurfaceSession = {
  readonly user: { readonly id: string; readonly email: string }
  readonly session: { readonly activeOrganizationId: string | null }
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

export function toSurfaceSession(value: unknown): SurfaceSession | null {
  const root = record(value)
  const user = record(root?.user)
  const session = record(root?.session)
  if (
    !user ||
    !session ||
    typeof user.id !== "string" ||
    !user.id ||
    typeof user.email !== "string" ||
    !user.email
  )
    return null
  return {
    user: { id: user.id, email: user.email },
    session: {
      activeOrganizationId:
        typeof session.activeOrganizationId === "string"
          ? session.activeOrganizationId
          : null,
    },
  }
}
