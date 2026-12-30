import "server-only"

import { cache } from "react"
import { listStudioUserOrganizations } from "@/shared/org/studio-org.server"
import { readSurfaceSession } from "../../../../auth/src/shared/auth/surface-session.server"
import { loadStudioOnboardingView } from "./studio-onboarding.state.server"

export const readOnboardingProgress = cache(async () => {
  const session = await readSurfaceSession()
  if (!session?.user || !session.session) return null
  const organizations = await listStudioUserOrganizations(session.user.id)
  return loadStudioOnboardingView(session.user.id, organizations)
})
