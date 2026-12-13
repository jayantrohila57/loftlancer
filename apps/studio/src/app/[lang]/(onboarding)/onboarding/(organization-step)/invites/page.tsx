import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { StudioOnboardingInvitations } from "@/shared/onboarding/studio-onboarding-invitations.client"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function ReceivedInvitations({ params }: LangPageProps) {
  const { lang } = await params
  await requireStudioAccess(lang, { returnPath: `/${lang}/onboarding/invites` })
  return <StudioOnboardingInvitations />
}

export default function OnboardingInvitationsPage(props: LangPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <ReceivedInvitations {...props} />
    </Suspense>
  )
}
