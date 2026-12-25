import type { Db } from "@packages/drizzle"
import { getDb } from "@packages/drizzle"
import { member, organizationJoinRequest, user } from "@packages/drizzle/schema"
import { createFailed, createSuccess } from "@packages/orpc"
import { ORPCError } from "@packages/orpc/server"
import { and, eq } from "drizzle-orm"
import { orgRoleHasPermission } from "../../shared/org.organization-access-control"
import {
  createOrRefreshJoinRequest,
  hasPendingOrganizationInvitation,
  isOrganizationMember,
  listOrganizationJoinRequestInbox,
  listUserOrganizationJoinRequests,
  organizationExists,
  searchJoinableOrganizations,
  withdrawOrganizationJoinRequest,
} from "../repositories/org.repository.join-requests"
import { recordManagementEvent } from "./org.service.management-history"

export const organizationJoinRequestService = {
  async withdraw(requestId: string, userId: string) {
    if (!(await withdrawOrganizationJoinRequest(requestId, userId)))
      return createFailed("This request is no longer pending.", {
        code: "REQUEST_NOT_PENDING",
      })
    return createSuccess({ withdrawn: true }, "Request withdrawn.")
  },
  async search({
    term,
    userId,
    email,
    type,
    offset,
  }: {
    term: string
    userId: string
    email: string
    type?: "freelancer" | "studio" | "agency" | "company"
    offset?: number
  }) {
    const { organizations, counts, nextOffset } =
      await searchJoinableOrganizations({
        term,
        userId,
        email,
        type,
        offset,
      })
    return createSuccess(
      { organizations, counts, nextOffset },
      "Organizations found."
    )
  },

  async create({
    organizationId,
    userId,
    email,
    message,
  }: {
    readonly organizationId: string
    readonly userId: string
    readonly email: string
    readonly message?: string
  }) {
    if (!(await organizationExists(organizationId))) {
      return createFailed("Organization not found.", {
        code: "ORGANIZATION_NOT_FOUND",
      })
    }
    if (await isOrganizationMember({ organizationId, userId })) {
      return createFailed("You already belong to this organization.", {
        code: "ALREADY_A_MEMBER",
      })
    }
    if (await hasPendingOrganizationInvitation({ organizationId, email })) {
      return createFailed(
        "You already have an invitation to this organization.",
        {
          code: "INVITATION_ALREADY_EXISTS",
        }
      )
    }

    const request = await createOrRefreshJoinRequest({
      organizationId,
      userId,
      message,
    })
    return createSuccess(
      { requestId: request.id, status: request.status },
      "Access request submitted."
    )
  },

  async mine(
    userId: string,
    offset?: number,
    type?: "freelancer" | "studio" | "agency" | "company"
  ) {
    const result = await listUserOrganizationJoinRequests(userId, offset, type)
    return createSuccess(result, "Your access requests loaded.")
  },

  async inbox({
    organizationId,
    role,
  }: {
    organizationId: string
    role: string
  }) {
    if (!orgRoleHasPermission(role, "invitationsManage")) {
      throw new ORPCError("FORBIDDEN", {
        message: "You cannot manage organization invitations.",
        data: { code: "rbac.invitations_manage_required" },
      })
    }
    const requests = await listOrganizationJoinRequestInbox(organizationId)
    return createSuccess({ requests }, "Access requests loaded.")
  },

  async respond(input: JoinRequestReviewInput) {
    return respondToOrganizationJoinRequest(input, async (email) => {
      const { getAuth } = await import("@packages/better-auth")
      const result = await getAuth().api.createInvitation({
        body: { email, organizationId: input.organizationId, role: "member" },
        headers: input.headers,
      })
      if (!result?.id)
        throw new Error("Could not send the organization invitation.")
    })
  },
}

type JoinRequestReviewInput = {
  readonly organizationId: string
  readonly reviewerId: string
  readonly role: string
  readonly requestId: string
  readonly decision: "approve" | "decline"
  readonly headers: Headers
}
type ReviewStatus = "declined" | "joined" | "invited"
type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0]
// A claim lives longer than the serverless request timeout. A reviewer can
// retry a stale claim; the actual invitation/membership is reconciled first.
const REVIEW_CLAIM_MS = 10 * 60 * 1000

export async function respondToOrganizationJoinRequest(
  input: JoinRequestReviewInput,
  createInvitation: (email: string) => Promise<void>
) {
  const { organizationId, reviewerId, role, requestId, decision } = input
  if (!orgRoleHasPermission(role, "invitationsManage")) {
    throw new ORPCError("FORBIDDEN", {
      message: "You cannot manage organization invitations.",
      data: { code: "rbac.invitations_manage_required" },
    })
  }
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const scope = and(
    eq(organizationJoinRequest.id, requestId),
    eq(organizationJoinRequest.organizationId, organizationId)
  )
  async function getRequest(tx: Transaction) {
    const [request] = await tx
      .select({
        id: organizationJoinRequest.id,
        userId: user.id,
        email: user.email,
        status: organizationJoinRequest.status,
        reviewedAt: organizationJoinRequest.reviewedAt,
        reviewedBy: organizationJoinRequest.reviewedBy,
      })
      .from(organizationJoinRequest)
      .innerJoin(user, eq(user.id, organizationJoinRequest.userId))
      .where(scope)
      .for("update", { of: organizationJoinRequest })
    return request
  }
  async function complete(tx: Transaction, status: ReviewStatus) {
    await tx
      .update(organizationJoinRequest)
      .set({
        status,
        reviewedAt: new Date(),
        reviewedBy: reviewerId,
        updatedAt: new Date(),
      })
      .where(scope)
    await recordManagementEvent(
      {
        organizationId,
        actorUserId: reviewerId,
        action:
          status === "declined"
            ? "organization.join_request.declined"
            : "organization.join_request.approved",
        subjectId: requestId,
      },
      tx
    )
    return createSuccess({ status }, "Request reviewed.")
  }
  async function readActualState(
    tx: Transaction,
    request: { userId: string; email: string }
  ): Promise<"joined" | "invited" | null> {
    if (
      await isOrganizationMember({
        organizationId,
        userId: request.userId,
        executor: tx,
      })
    )
      return "joined"
    if (
      await hasPendingOrganizationInvitation({
        organizationId,
        email: request.email,
        executor: tx,
      })
    )
      return "invited"
    return null
  }
  const claimed = await db.transaction(async (tx) => {
    const [reviewer] = await tx
      .select({ role: member.role })
      .from(member)
      .where(
        and(
          eq(member.organizationId, organizationId),
          eq(member.userId, reviewerId)
        )
      )
      .limit(1)
    if (!reviewer || !orgRoleHasPermission(reviewer.role, "invitationsManage"))
      throw new ORPCError("FORBIDDEN", {
        message: "You cannot manage organization invitations.",
      })
    const request = await getRequest(tx)
    if (request?.status !== "pending")
      return {
        kind: "done" as const,
        response: createFailed("This request is no longer pending.", {
          code: "REQUEST_NOT_PENDING",
        }),
      }
    if (
      request.reviewedAt &&
      Date.now() - request.reviewedAt.getTime() < REVIEW_CLAIM_MS
    )
      return {
        kind: "done" as const,
        response: createFailed("This request is already being reviewed.", {
          code: "REQUEST_IN_PROGRESS",
        }),
      }
    const actual = await readActualState(tx, request)
    if (decision === "decline") {
      if (request.reviewedAt && actual)
        return {
          kind: "done" as const,
          response: createFailed(
            "A previous approval produced an invitation or membership. Reconcile it before declining.",
            { code: "REQUEST_ALREADY_INVITED" }
          ),
        }
      return { kind: "done" as const, response: await complete(tx, "declined") }
    }
    if (actual)
      return { kind: "done" as const, response: await complete(tx, actual) }
    const reviewedAt = new Date()
    await tx
      .update(organizationJoinRequest)
      .set({ reviewedAt, reviewedBy: reviewerId, updatedAt: reviewedAt })
      .where(scope)
    return { kind: "claimed" as const, request, reviewedAt }
  })
  if (claimed.kind === "done") return claimed.response

  // Never call Better Auth/provider hooks inside the one-connection DB transaction.
  // The committed claim prevents another reviewer or withdrawal from racing it.
  try {
    await createInvitation(claimed.request.email)
  } catch {
    // Better Auth may persist the invitation before a mail provider fails.
    // Reconcile against real data below rather than creating a duplicate.
  }
  return db.transaction(async (tx) => {
    const request = await getRequest(tx)
    if (
      request?.status !== "pending" ||
      request.reviewedBy !== reviewerId ||
      request.reviewedAt?.getTime() !== claimed.reviewedAt.getTime()
    )
      return createFailed("This request is no longer being reviewed.", {
        code: "REQUEST_NOT_PENDING",
      })
    const actual = await readActualState(tx, request)
    if (actual) return complete(tx, actual)
    await tx
      .update(organizationJoinRequest)
      .set({ reviewedAt: null, reviewedBy: null, updatedAt: new Date() })
      .where(scope)
    return createFailed(
      "Could not send the organization invitation. Please retry.",
      { code: "INVITATION_SEND_FAILED" }
    )
  })
}
