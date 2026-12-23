import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioJoinOnboarding } from "@/shared/onboarding/studio-join.guard.server"
import { StudioOnboardingRequestAccess } from "@/shared/onboarding/studio-onboarding-request-access.client"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function RequestAccessContent({ params }: LangPageProps) {
  const { lang } = await params
  await requireStudioJoinOnboarding(lang, "/onboarding/join/request")
  return <StudioOnboardingRequestAccess />
}

export default function RequestAccessPage(props: LangPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <RequestAccessContent {...props} />
    </Suspense>
  )
}
