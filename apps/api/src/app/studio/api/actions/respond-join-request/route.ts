import { respondStudioJoinRequest } from "@studio/shared/org/studio-org-management.action-service.server"
import { z } from "zod"
import {
  defineStudioAction,
  studioActionId,
  studioActionScope,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionScope
    .extend({
      requestId: studioActionId,
      decision: z.enum(["approve", "decline"]),
    })
    .strict(),
  respondStudioJoinRequest
)
