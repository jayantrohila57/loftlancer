import { studioSaveProfileSchema } from "@studio/shared/actions/studio-action-schema"
import { saveStudioOrganizationProfile } from "@studio/shared/org/studio-org-management.action-service.server"
import { defineStudioAction } from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioSaveProfileSchema,
  saveStudioOrganizationProfile
)
