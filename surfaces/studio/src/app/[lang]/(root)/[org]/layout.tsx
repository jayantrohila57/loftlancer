import { ShellAccountLoading } from "@modules/shell"
import type { ReactNode } from "react"
import { Suspense } from "react"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { StudioRememberOrgCookie } from "@/shared/org/studio-org-cookie.client"
import { StudioWorkspaceShell } from "@/shared/shell/studio-workspace-shell"
import type { OrgLayoutProps } from "@/shared/types/studio.app.types"

export const instant = false

export default async function StudioOrgLayout({
  children,
  params,
}: {
  readonly children: ReactNode
  readonly params: OrgLayoutProps["params"]
}) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  return (
    <StudioWorkspaceShell
      params={params}
      organization={{
        name: organization.name,
        slug: organization.slug,
        role: organization.role,
      }}
    >
      <StudioRememberOrgCookie slug={org} />
      <Suspense fallback={<ShellAccountLoading />}>{children}</Suspense>
    </StudioWorkspaceShell>
  )
}
