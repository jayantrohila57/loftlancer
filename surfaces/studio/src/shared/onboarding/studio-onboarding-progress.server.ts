import "server-only"

import { getAuth, getSessionCookie } from "@packages/better-auth"
import { headers } from "next/headers"
import { connection } from "next/server"
import { cache } from "react"
import { listStudioUserOrganizations } from "@/shared/org/studio-org.server"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../auth/src/shared/api/app-read.server"
import { loadStudioOnboardingView } from "./studio-onboarding.state.server"

export const readOnboardingProgress = cache(async () => {
  await connection()
  const requestHeaders = await headers()
  const session = usesUnifiedAppApi()
    ? requestHeaders.get("cookie")
      ? await readAppApi<
          Awaited<ReturnType<ReturnType<typeof getAuth>["api"]["getSession"]>>
        >("session")
      : null
    : getSessionCookie(requestHeaders)
      ? await getAuth().api.getSession({ headers: requestHeaders })
      : null
  if (!session?.user || !session.session) return null
  const organizations = await listStudioUserOrganizations(session.user.id)
  return loadStudioOnboardingView(session.user.id, organizations)
})
