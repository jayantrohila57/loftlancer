import type { ReactNode } from "react"
import { StudioOrganizationsPageLayout } from "@/shared/shell/studio-organizations-page-layout.client"
export default function StudioOrganizationsLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <StudioOrganizationsPageLayout>{children}</StudioOrganizationsPageLayout>
  )
}
