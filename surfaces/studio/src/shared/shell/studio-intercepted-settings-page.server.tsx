import "server-only"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"
import { StudioOrganizationSettingsDialog } from "./studio-organization-settings-dialog.client"
import { StudioPersonalSettingsPage } from "./studio-personal-settings-page.server"
import { StudioSettingsPageLayout } from "./studio-settings-page-layout.client"

type SettingsProps = OrgPageProps & {
  readonly searchParams: Promise<{ page?: string }>
}
const pages: Readonly<
  Record<string, (props: SettingsProps) => Promise<ReactNode>>
> = {
  danger: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/danger/page"
    )
    return <Page params={params} />
  },
  general: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/general/page"
    )
    return <Page params={params} />
  },
  history: async ({ params, searchParams }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/history/page"
    )
    return <Page params={params} searchParams={searchParams} />
  },
  invitations: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/invitations/page"
    )
    return <Page params={params} />
  },
  members: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/members/page"
    )
    return <Page params={params} />
  },
  ownership: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/ownership/page"
    )
    return <Page params={params} />
  },
  roles: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/roles/page"
    )
    return <Page params={params} />
  },
  security: async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/(manage)/security/page"
    )
    return <Page params={params} />
  },
  "billing/details": async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/details/page"
    )
    return <Page params={params} />
  },
  "billing/invoices": async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/invoices/page"
    )
    return <Page params={params} />
  },
  billing: async () => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/page"
    )
    return <Page />
  },
  "billing/payment-history": async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/payment-history/page"
    )
    return <Page params={params} />
  },
  "billing/payment-methods": async ({ params }) => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/payment-methods/page"
    )
    return <Page params={params} />
  },
  "billing/plans": async () => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/plans/page"
    )
    return <Page />
  },
  "billing/subscription": async () => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/subscription/page"
    )
    return <Page />
  },
  "billing/usage-entitlements": async () => {
    const { default: Page } = await import(
      "../../app/[lang]/(root)/settings/[org]/billing/usage-entitlements/page"
    )
    return <Page />
  },
}

export default async function StudioInterceptedSettingsPage({
  params,
  searchParams,
}: {
  readonly params: Promise<{ lang: string; org: string; section?: string[] }>
  readonly searchParams: Promise<{ page?: string }>
}) {
  const { lang, org, section } = await params
  if (org === "_account")
    return (
      <StudioPersonalSettingsPage lang={lang} section={section} intercepted />
    )
  const { organization } = await requireStudioOrganization(lang, org)
  const access = studioOrgRoleAccess(organization.role)
  const key =
    (section ?? []).join("/") || (access.canViewGeneral ? "general" : "roles")
  const render = pages[key]
  if (!render || !Object.hasOwn(pages, key)) notFound()
  const billing = key === "billing" || key.startsWith("billing/")
  const orgParams = Promise.resolve({ lang, org })
  const content =
    billing && !access.canViewBilling ? (
      <StudioUnauthorized params={orgParams} />
    ) : (
      await render({ params: orgParams, searchParams })
    )
  return (
    <StudioOrganizationSettingsDialog
      organization={{
        slug: organization.slug,
        name: organization.name,
        role: organization.role,
      }}
      intercepted
    >
      <StudioSettingsPageLayout
        slug={organization.slug}
        role={organization.role}
        billing={billing}
      >
        {content}
      </StudioSettingsPageLayout>
    </StudioOrganizationSettingsDialog>
  )
}
