import { organizationSetupPatchSchema } from "@modules/org"
import { saveStudioOrganizationProfile } from "@studio/shared/org/studio-org-management.action-service.server"
import {
  defineStudioAction,
  studioActionScope,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionScope.extend({ patch: organizationSetupPatchSchema }).strict(),
  saveStudioOrganizationProfile
)
