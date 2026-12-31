import type { BetterAuthOrganizationPluginOptions } from "@packages/better-auth"
import { APIError } from "@packages/better-auth"
import { getDb } from "@packages/drizzle"
import {
  invitation,
  member,
  orgEntitlement,
  orgStorageItem,
  ssoProvider,
} from "@packages/drizzle/schema"
import { emitOperationalMetric, logger } from "@packages/logger/server"
import { and, eq, ne } from "drizzle-orm"
import { isValidOrganizationSlug } from "../../utils/org.slug"
import {
  parseOrganizationMetadataSetup,
  validateCreateOrganizationInput,
} from "../../utils/validation/org.create.schema"
import { invitationAssignsOwnerRole } from "../../utils/validation/org.invitation-role"
import { syncJoinRequestInvitationStatus } from "../repositories/org.repository.join-requests"
import { recordObservedManagementEvent } from "../services/org.service.management-history"
import {
  assertUserCanCreateOwnedOrg,
  provisionOrganizationOnCreate,
} from "../services/org.service.provisioning"
import {
  deferOrgCreateAfterCommit,
  isOrgCreateTransactionActive,
  readOrgAuthActorUserId,
} from "./org.auth-request-context"
import { sendOrgInvitationEmail } from "./org.invitation-email"
import {
  assertInvitationRolePolicy,
  assertMemberRemovalPolicy,
  assertMemberRoleUpdatePolicy,
  resolveOrgMembershipActorRole,
} from "./org.membership-policy"
import {
  orgOrganizationAccessControl,
  orgOrganizationPluginRoles,
} from "./org.organization-roles"

const ORG_INVITATION_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 7

/** Better Auth `organization()` options wired from `configureBetterAuth`. */
export function buildOrgOrganizationPluginOptions(): BetterAuthOrganizationPluginOptions {
  return {
    ac: orgOrganizationAccessControl as BetterAuthOrganizationPluginOptions["ac"],
    allowUserToCreateOrganization: true,
    invitationExpiresIn: ORG_INVITATION_EXPIRES_IN_SECONDS,
    requireEmailVerificationOnInvitation: true,
    roles: orgOrganizationPluginRoles,
    async sendInvitationEmail(data) {
      const actorRole = await resolveOrgMembershipActorRole({
        organizationId: data.organization.id,
        inviterId: data.inviter.user.id,
      })
      if (!actorRole)
        throw APIError.from("FORBIDDEN", {
          code: "ORG_ROLE_ASSIGN_FORBIDDEN",
          message: "org.role_assign_forbidden",
        })
      assertInvitationRolePolicy({
        actorRole,
        invitationRole: data.invitation.role,
      })
      await sendOrgInvitationEmail({
        id: data.id,
        email: data.email,
        organization: data.organization,
        invitation: {
          inviterId: data.invitation.inviterId ?? data.inviter.user.id,
        },
      })
    },
    organizationHooks: {
      async afterUpdateOrganization(data) {
        if (data.organization)
          await recordObservedManagementEvent({
            organizationId: data.organization.id,
            actorUserId: data.user.id,
            action: "organization.identity.updated",
          })
      },
      async afterUpdateMemberRole(data) {
        const actor = readOrgAuthActorUserId()
        if (actor)
          await recordObservedManagementEvent({
            organizationId: data.organization.id,
            actorUserId: actor,
            action: "organization.member.role.updated",
            subjectId: data.member.userId,
            previousRole: data.previousRole,
            nextRole: data.member.role,
          })
      },
      async afterRemoveMember(data) {
        const actor = readOrgAuthActorUserId()
        if (actor)
          await recordObservedManagementEvent({
            organizationId: data.organization.id,
            actorUserId: actor,
            action: "organization.member.removed",
            subjectId: data.member.userId,
            previousRole: data.member.role,
          })
      },
      async afterCreateInvitation(data) {
        await recordObservedManagementEvent({
          organizationId: data.organization.id,
          actorUserId: data.inviter.id,
          action: "organization.invitation.created",
          subjectId: data.invitation.id,
          nextRole: data.invitation.role,
        })
      },
      async afterCancelInvitation(data) {
        await recordObservedManagementEvent({
          organizationId: data.organization.id,
          actorUserId: data.cancelledBy.id,
          action: "organization.invitation.canceled",
          subjectId: data.invitation.id,
        })
      },
      async afterAcceptInvitation(data) {
        await recordObservedManagementEvent({
          organizationId: data.organization.id,
          actorUserId: data.user.id,
          action: "organization.invitation.accepted",
          subjectId: data.invitation.id,
          nextRole: data.member.role,
        })
        await syncJoinRequestInvitationStatus(
          data.organization.id,
          data.user.id,
          "joined"
        )
      },
      async afterRejectInvitation(data) {
        await recordObservedManagementEvent({
          organizationId: data.organization.id,
          actorUserId: data.user.id,
          action: "organization.invitation.declined",
          subjectId: data.invitation.id,
        })
        await syncJoinRequestInvitationStatus(
          data.organization.id,
          data.user.id,
          "declined"
        )
      },
      async beforeCreateInvitation(data) {
        const actorRole = await resolveOrgMembershipActorRole({
          organizationId: data.invitation.organizationId,
          inviterId: data.invitation.inviterId,
        })
        if (!actorRole) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_ROLE_ASSIGN_FORBIDDEN",
            message: "org.role_assign_forbidden",
          })
        }
        assertInvitationRolePolicy({
          actorRole,
          invitationRole: data.invitation.role,
        })
      },
      async beforeAcceptInvitation(data) {
        if (invitationAssignsOwnerRole(data.invitation.role)) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_INVITE_OWNER_NOT_ALLOWED",
            message: "org.invite_owner_not_allowed",
          })
        }
      },
      async beforeUpdateMemberRole(data) {
        const actorRole = await resolveOrgMembershipActorRole({
          organizationId: data.organization.id,
        })
        if (!actorRole) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_ROLE_ASSIGN_FORBIDDEN",
            message: "org.role_assign_forbidden",
          })
        }
        assertMemberRoleUpdatePolicy({
          actorRole,
          targetCurrentRole: data.member.role,
          nextRole: data.newRole,
        })
      },
      async beforeRemoveMember(data) {
        const actorRole = await resolveOrgMembershipActorRole({
          organizationId: data.organization.id,
        })
        if (!actorRole) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_MEMBER_ELEVATED_FORBIDDEN",
            message: "org.member_elevated_forbidden",
          })
        }
        assertMemberRemovalPolicy({
          actorRole,
          targetRole: data.member.role,
        })
      },
      async beforeDeleteOrganization(data) {
        const db = getDb()
        if (!db)
          throw APIError.from("INTERNAL_SERVER_ERROR", {
            code: "ORG_DELETE_CHECK_FAILED",
            message: "Could not verify whether organization deletion is safe.",
          })
        const id = data.organization.id
        const [entitlement] = await db
          .select({
            customer: orgEntitlement.autumnCustomerId,
            plan: orgEntitlement.planTier,
            status: orgEntitlement.subscriptionStatus,
          })
          .from(orgEntitlement)
          .where(eq(orgEntitlement.organizationId, id))
          .limit(1)
        const [otherMember] = await db
          .select({ id: member.id })
          .from(member)
          .where(
            and(eq(member.organizationId, id), ne(member.userId, data.user.id))
          )
          .limit(1)
        const [file] = await db
          .select({ id: orgStorageItem.id })
          .from(orgStorageItem)
          .where(eq(orgStorageItem.organizationId, id))
          .limit(1)
        const [connection] = await db
          .select({ id: ssoProvider.id })
          .from(ssoProvider)
          .where(eq(ssoProvider.organizationId, id))
          .limit(1)
        const [pendingInvite] = await db
          .select({ id: invitation.id })
          .from(invitation)
          .where(
            and(
              eq(invitation.organizationId, id),
              eq(invitation.status, "pending")
            )
          )
          .limit(1)
        if (
          !entitlement ||
          entitlement.customer ||
          entitlement.plan !== "free" ||
          entitlement.status !== "active" ||
          otherMember ||
          file ||
          connection ||
          pendingInvite
        ) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_DELETE_TEARDOWN_REQUIRED",
            message:
              "Organization deletion requires a verified billing, storage and membership cleanup. Contact support.",
          })
        }
      },
      async beforeUpdateOrganization(data) {
        const { name, slug, logo } = data.organization
        if (
          (name !== undefined &&
            (name.trim().length < 2 || name.trim().length > 100)) ||
          (slug !== undefined && !isValidOrganizationSlug(slug)) ||
          (logo && (!URL.canParse(logo) || new URL(logo).protocol !== "https:"))
        ) {
          throw APIError.from("BAD_REQUEST", {
            code: "INVALID_ORGANIZATION_SETUP",
            message: "Invalid organization name or URL slug.",
          })
        }
      },
      async beforeCancelInvitation(data) {
        const actorRole = await resolveOrgMembershipActorRole({
          organizationId: data.organization.id,
          inviterId: data.cancelledBy.id,
        })
        if (!actorRole) {
          throw APIError.from("FORBIDDEN", {
            code: "ORG_ROLE_ASSIGN_FORBIDDEN",
            message: "org.role_assign_forbidden",
          })
        }
        assertInvitationRolePolicy({
          actorRole,
          invitationRole: data.invitation.role,
        })
      },
      async beforeCreateOrganization(data) {
        // Creating directly via the unbound adapter bypasses atomic quota enforcement.
        if (!isOrgCreateTransactionActive()) {
          throw APIError.from("INTERNAL_SERVER_ERROR", {
            code: "ORGANIZATION_CREATE_TRANSACTION_REQUIRED",
            message: "Organization creation is temporarily unavailable.",
          })
        }
        const rawMetadata = data.organization.metadata
        const metadata =
          typeof rawMetadata === "string"
            ? (JSON.parse(rawMetadata) as { setup?: unknown })
            : (rawMetadata as { setup?: unknown } | null)
        const validated = validateCreateOrganizationInput({
          name: data.organization.name ?? "",
          slug: data.organization.slug ?? "",
          logo: data.organization.logo ?? undefined,
          setup:
            metadata && Object.keys(metadata).length === 0
              ? undefined
              : (metadata?.setup ?? rawMetadata),
        })
        if (!validated.success) {
          throw APIError.from("BAD_REQUEST", {
            code: "INVALID_ORGANIZATION_SETUP",
            message: "Invalid organization details",
          })
        }
        await assertUserCanCreateOwnedOrg({ userId: data.user.id })
      },
      async afterCreateOrganization(data) {
        deferOrgCreateAfterCommit(async () => {
          // Record only fully committed organization and owner membership.
          emitOperationalMetric("loftlancer.org.created", 1)
          await recordObservedManagementEvent({
            organizationId: data.organization.id,
            actorUserId: data.user.id,
            action: "organization.created",
          })
          const metadata =
            typeof data.organization.metadata === "string"
              ? JSON.parse(data.organization.metadata)
              : data.organization.metadata
          const setup = parseOrganizationMetadataSetup(metadata?.setup)
          try {
            await provisionOrganizationOnCreate({
              organizationId: data.organization.id,
              setup: setup ?? undefined,
              organizationName: data.organization.name,
              ownerEmail: data.user.email,
            })
          } catch (error) {
            logger.error("org.provision.after_create_failed", {
              app: "auth",
              module: "org",
              outcome: "error",
              errorCode: "org_provision_after_create_failed",
              output: {
                organizationId: data.organization.id,
                userId: data.user.id,
                message: error instanceof Error ? error.message : "unknown",
              },
            })
          }
        })
      },
    },
  }
}
