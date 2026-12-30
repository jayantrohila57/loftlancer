import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioPageSection } from "@/shared/shell/studio-page-section"
import type { OrgPageProps } from "@/shared/types/studio.app.types"

async function StudioOrgHomeContent({ params }: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  const t = await getServerTranslations(params, "ui")
  return (
    <StudioPageSection title={organization.name} description={t("studio")}>
      <p className="text-sm text-muted-foreground">
        {t("organizationSummary")}
      </p>
    </StudioPageSection>
  )
}

import { Skeleton } from "@packages/ui/components/skeleton"
import { Suspense } from "react"

export default function StudioOrgHomePage(props: OrgPageProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8 sm:px-6"
        >
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
      }
    >
      <StudioOrgHomeContent {...props} />
    </Suspense>
  )
}
