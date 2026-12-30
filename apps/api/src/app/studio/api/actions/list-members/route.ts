import { listStudioManagementMembers } from "@studio/shared/org/studio-org-management.action-service.server"
import { z } from "zod"
import {
  defineStudioAction,
  studioActionScope,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionScope
    .extend({
      search: z.string().max(200),
      page: z.number().int().min(1).max(10000),
    })
    .strict(),
  listStudioManagementMembers
)
