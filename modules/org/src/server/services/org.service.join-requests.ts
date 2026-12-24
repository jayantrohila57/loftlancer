import { getAuth } from "@packages/better-auth"
import { getDb } from "@packages/drizzle"
import { organizationJoinRequest, user } from "@packages/drizzle/schema"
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

  async respond({
    organizationId,
    reviewerId,
    role,
    requestId,
    decision,
    headers,
  }: {
    readonly organizationId: string
    readonly reviewerId: string
    readonly role: string
    readonly requestId: string
    readonly decision: "approve" | "decline"
    readonly headers: Headers
  }) {
    if (!orgRoleHasPermission(role, "invitationsManage")) {
      throw new ORPCError("FORBIDDEN", {
        message: "You cannot manage organization invitations.",
        data: { code: "rbac.invitations_manage_required" },
      })
    }

    const db = getDb()
    if (!db) throw new Error("Database unavailable")
    return db.transaction(async (tx) => {
      const [request] = await tx
        .select({
          id: organizationJoinRequest.id,
          userId: user.id,
          email: user.email,
          status: organizationJoinRequest.status,
        })
        .from(organizationJoinRequest)
        .innerJoin(user, eq(user.id, organizationJoinRequest.userId))
        .where(
          and(
            eq(organizationJoinRequest.id, requestId),
            eq(organizationJoinRequest.organizationId, organizationId)
          )
        )
        .for("update", { of: organizationJoinRequest })
      if (request?.status !== "pending")
        return createFailed("This request is no longer pending.", {
          code: "REQUEST_NOT_PENDING",
        })
      let status: "declined" | "joined" | "invited" = "declined"
      if (decision === "approve") {
        if (
          await isOrganizationMember({ organizationId, userId: request.userId })
        )
          status = "joined"
        else {
          if (
            !(await hasPendingOrganizationInvitation({
              organizationId,
              email: request.email,
            }))
          ) {
            const result = await getAuth().api.createInvitation({
              body: { email: request.email, organizationId, role: "member" },
              headers,
            })
            if (!result?.id)
              throw new ORPCError("INTERNAL_SERVER_ERROR", {
                message: "Could not send the organization invitation.",
              })
          }
          status = "invited"
        }
      }
      await tx
        .update(organizationJoinRequest)
        .set({
          status,
          reviewedAt: new Date(),
          reviewedBy: reviewerId,
          updatedAt: new Date(),
        })
        .where(eq(organizationJoinRequest.id, requestId))
      await recordManagementEvent(
        {
          organizationId,
          actorUserId: reviewerId,
          action:
            decision === "approve"
              ? "organization.join_request.approved"
              : "organization.join_request.declined",
          subjectId: requestId,
        },
        tx
      )
      return createSuccess({ status }, "Request reviewed.")
    })
  },
}
