import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { loadStudioOnboardingView } from "@/shared/onboarding/studio-onboarding.state.server"
import { StudioOnboardingWelcome } from "@/shared/onboarding/studio-onboarding-welcome"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import { listStudioUserOrganizations } from "@/shared/org/studio-org.server"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function OnboardingPageContent({ params }: LangPageProps) {
  const { lang } = await params
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}/onboarding`,
  })
  const organizations = await listStudioUserOrganizations(session.user.id)
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  if (view.finished && view.organizationSlug)
    redirectStudio(lang, `/${view.organizationSlug}`)
  return <StudioOnboardingWelcome params={params} />
}

export default function OnboardingPage(props: LangPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center bg-background">
          <Spinner />
        </div>
      }
    >
      <OnboardingPageContent {...props} />
    </Suspense>
  )
}
