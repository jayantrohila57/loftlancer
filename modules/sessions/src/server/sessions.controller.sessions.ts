import { protectedProcedure } from "@modules/security/server/shared/security.procedure"
import { z } from "zod"
import { sessionsRoutes } from "../utils/config/sessions.config.sessions"
import { listSessionsOutputSchema } from "../utils/validation/sessions.sessions.list.schema"
import { sessionsService } from "./services/sessions.service.router"
import { revokeOwnedSession } from "./services/sessions.service.sessions.revoke"

export const sessionsController = {
  list: protectedProcedure
    .route(sessionsRoutes.list)
    .output(listSessionsOutputSchema)
    .handler(async ({ context }) =>
      listSessionsOutputSchema.parse(
        await sessionsService.list({ system: { userId: context.auth.user.id } })
      )
    ),
  revoke: protectedProcedure
    .route(sessionsRoutes.revoke)
    .input(z.strictObject({ sessionId: z.string().min(1).max(200) }))
    .output(z.strictObject({ status: z.literal(true) }))
    .handler(({ context, input }) =>
      revokeOwnedSession({
        userId: context.auth.user.id,
        currentSessionId: context.auth.session.id,
        targetSessionId: input.sessionId,
        headers: context.headers,
        responseHeaders: context.responseHeaders,
      })
    ),
}
