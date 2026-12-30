import { BillingPaymentHistoryPage } from "@modules/billing"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"

export default async function StudioBillingDetail({ params }: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canManageBilling)
    return <StudioUnauthorized params={params} />
  return <BillingPaymentHistoryPage />
}
