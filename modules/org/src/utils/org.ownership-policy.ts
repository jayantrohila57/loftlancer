import { isOrganizationOwnerRole } from "./org.member-role"

type Membership = { id: string; userId: string; role: string }

export function resolveOwnershipTransfer(
  memberships: readonly Membership[],
  actorUserId: string,
  targetMemberId: string
) {
  const actor = memberships.find((row) => row.userId === actorUserId)
  const target = memberships.find((row) => row.id === targetMemberId)
  if (!actor || !isOrganizationOwnerRole(actor.role))
    return { status: "forbidden" as const }
  if (!target || target.id === actor.id || isOrganizationOwnerRole(target.role))
    return { status: "invalid_target" as const }
  return {
    status: "ok" as const,
    actorId: actor.id,
    targetId: target.id,
    targetUserId: target.userId,
    targetRole: target.role,
  }
}
