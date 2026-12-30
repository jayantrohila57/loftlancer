import type { ReactNode } from "react"
import { listStudioOrganizationsForSession } from "@/shared/auth/studio.session"
import {
  loadStudioOnboardingView,
  studioOnboardingResumePath,
} from "@/shared/onboarding/studio-onboarding.state.server"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

export const instant = false

export default async function StudioLayout({
  children,
  params,
}: {
  readonly children: ReactNode
  readonly params: LangLayoutProps["params"]
}) {
  const { lang } = await params
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  if (organizations.length === 0) redirectStudio(lang, "/onboarding")
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  if (!view.finished) redirectStudio(lang, studioOnboardingResumePath(view))
  return children
}
