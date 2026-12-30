import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioJoinOnboarding } from "@/shared/onboarding/studio-join.guard.server"
import { StudioOnboardingJoinFinish } from "@/shared/onboarding/studio-onboarding-join-finish.client"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function Content({ params }: LangPageProps) {
  const { lang } = await params
  const { organizations } = await requireStudioJoinOnboarding(
    lang,
    "/onboarding/join/finish"
  )
  if (!organizations.length) redirectStudio(lang, "/onboarding/join")
  return <StudioOnboardingJoinFinish organizations={organizations} />
}
export default function Page(props: LangPageProps) {
  return (
    <Suspense fallback={<Spinner />}>
      <Content {...props} />
    </Suspense>
  )
}
