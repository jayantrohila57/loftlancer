import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { StudioOnboardingWelcome } from "@/shared/onboarding/studio-onboarding-welcome"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function OnboardingPageContent({ params }: LangPageProps) {
  const { lang } = await params
  await requireStudioAccess(lang, { returnPath: `/${lang}/onboarding` })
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
