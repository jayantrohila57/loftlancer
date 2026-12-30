import { studioActionScope } from "@studio/shared/actions/studio-action-schema"
import { listStudioJoinRequests } from "@studio/shared/org/studio-org-management.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionScope,
  listStudioJoinRequests
)
