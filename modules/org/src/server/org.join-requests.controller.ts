import { protectedProcedure } from "../../../security/src/server/shared/security.procedure"
import { organizationJoinRequestRoutes } from "../utils/config/org.join-requests.routes"
import {
  organizationJoinRequestCreateInputSchema,
  organizationJoinRequestCreateOutputSchema,
  organizationJoinRequestInboxOutputSchema,
  organizationJoinRequestMineInputSchema,
  organizationJoinRequestMineOutputSchema,
  organizationJoinRequestRespondInputSchema,
  organizationJoinRequestRespondOutputSchema,
  organizationJoinRequestWithdrawInputSchema,
  organizationJoinRequestWithdrawOutputSchema,
  organizationJoinSearchInputSchema,
  organizationJoinSearchOutputSchema,
} from "../utils/validation/org.join-requests.schema"
import { organizationJoinRequestService } from "./services/org.service.join-requests"
import { orgProcedure } from "./shared/org.procedure"

export const organizationJoinRequestsController = {
  withdraw: protectedProcedure
    .route(organizationJoinRequestRoutes.withdraw)
    .input(organizationJoinRequestWithdrawInputSchema)
    .output(organizationJoinRequestWithdrawOutputSchema)
    .handler(async ({ context, input }) =>
      organizationJoinRequestWithdrawOutputSchema.parse(
        await organizationJoinRequestService.withdraw(
          input.payload.requestId,
          context.auth.user.id
        )
      )
    ),
  search: protectedProcedure
    .route(organizationJoinRequestRoutes.search)
    .input(organizationJoinSearchInputSchema)
    .output(organizationJoinSearchOutputSchema)
    .handler(async ({ context, input }) =>
      organizationJoinSearchOutputSchema.parse(
        await organizationJoinRequestService.search({
          term: input.query.term,
          type: input.query.type,
          offset: input.query.offset,
          userId: context.auth.user.id,
          email: context.auth.user.email,
        })
      )
    ),
  create: protectedProcedure
    .route(organizationJoinRequestRoutes.create)
    .input(organizationJoinRequestCreateInputSchema)
    .output(organizationJoinRequestCreateOutputSchema)
    .handler(async ({ context, input }) =>
      organizationJoinRequestCreateOutputSchema.parse(
        await organizationJoinRequestService.create({
          organizationId: input.payload.organizationId,
          userId: context.auth.user.id,
          email: context.auth.user.email,
          message: input.payload.message,
        })
      )
    ),
  mine: protectedProcedure
    .route(organizationJoinRequestRoutes.mine)
    .input(organizationJoinRequestMineInputSchema)
    .output(organizationJoinRequestMineOutputSchema)
    .handler(async ({ context, input }) =>
      organizationJoinRequestMineOutputSchema.parse(
        await organizationJoinRequestService.mine(
          context.auth.user.id,
          input.query.offset,
          input.query.type
        )
      )
    ),
  inbox: orgProcedure
    .route(organizationJoinRequestRoutes.inbox)
    .output(organizationJoinRequestInboxOutputSchema)
    .handler(async ({ context }) =>
      organizationJoinRequestInboxOutputSchema.parse(
        await organizationJoinRequestService.inbox({
          organizationId: context.organizationId,
          role: context.orgRole,
        })
      )
    ),
  respond: orgProcedure
    .route(organizationJoinRequestRoutes.respond)
    .input(organizationJoinRequestRespondInputSchema)
    .output(organizationJoinRequestRespondOutputSchema)
    .handler(async ({ context, input }) =>
      organizationJoinRequestRespondOutputSchema.parse(
        await organizationJoinRequestService.respond({
          organizationId: context.organizationId,
          reviewerId: context.auth.user.id,
          role: context.orgRole,
          requestId: input.payload.requestId,
          decision: input.payload.decision,
          headers: context.headers,
        })
      )
    ),
}
