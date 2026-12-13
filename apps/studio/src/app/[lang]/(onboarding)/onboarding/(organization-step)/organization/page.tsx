import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { StudioOnboardingMinimalOrganization } from "@/shared/onboarding/studio-onboarding-minimal-organization.client"
import type { LangPageProps } from "@/shared/types/studio.app.types"

async function OrganizationPageContent({ params }: LangPageProps) {
  const { lang } = await params
  await requireStudioAccess(lang, {
    returnPath: `/${lang}/onboarding/organization`,
  })
  return <StudioOnboardingMinimalOrganization />
}

export default function OrganizationPage(props: LangPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <OrganizationPageContent {...props} />
    </Suspense>
  )
}
