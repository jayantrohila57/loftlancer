import { studioListMembersSchema } from "@studio/shared/actions/studio-action-schema"
import { listStudioManagementMembers } from "@studio/shared/org/studio-org-management.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioListMembersSchema,
  listStudioManagementMembers
)
