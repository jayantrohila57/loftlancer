import { transferStudioOwnership } from "@studio/shared/org/studio-org-management.action-service.server"
import {
  defineStudioAction,
  studioActionId,
  studioActionScope,
} from "../../../../../shared/studio/studio-action-handler"

export const POST = defineStudioAction(
  studioActionScope.extend({ targetMemberId: studioActionId }).strict(),
  transferStudioOwnership
)
