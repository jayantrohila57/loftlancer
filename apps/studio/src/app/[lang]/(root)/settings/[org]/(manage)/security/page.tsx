import { ShellAccountFrame, ShellAccountFrameSection } from "@modules/shell"
import { getDb } from "@packages/drizzle"
import { ssoProvider } from "@packages/drizzle/schema"
import { Badge } from "@packages/ui/components/badge"
import { asc, eq, sql } from "drizzle-orm"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../../../../../../auth/src/shared/api/app-read.server"

export default async function StudioOrganizationSecurityPage({
  params,
}: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canEditGeneral)
    return <StudioUnauthorized params={params} />
  const t = await getServerTranslations(params, "ui")
  const connections = usesUnifiedAppApi()
    ? await readAppApi<Awaited<ReturnType<typeof readLegacyConnections>>>(
        "sso-connections",
        { organizationId: organization.id }
      )
    : await readLegacyConnections(organization.id)
  return (
    <ShellAccountFrame>
      <ShellAccountFrameSection
        title={t("organizationSsoConnections")}
        description={t("organizationSsoConnectionsDescription")}
      >
        {connections.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("organizationSsoNoConnections")}
          </p>
        ) : (
          <ul className="divide-y">
            {connections.map((connection) => (
              <li
                key={connection.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <dl className="min-w-0 space-y-2 text-sm">
                  <div>
                    <dt className="text-muted-foreground">
                      {t("organizationSsoDomain")}
                    </dt>
                    <dd className="font-medium break-all">
                      {connection.domain}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">
                      {t("organizationSsoIssuer")}
                    </dt>
                    <dd className="break-all">{connection.issuer}</dd>
                  </div>
                </dl>
                <Badge variant="secondary">
                  {connection.protocol || t("organizationSsoUnconfigured")}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </ShellAccountFrameSection>
    </ShellAccountFrame>
  )
}

async function readLegacyConnections(organizationId: string) {
  const db = getDb()
  if (!db) throw new Error("Database unavailable.")
  return db
    .select({
      id: ssoProvider.id,
      domain: ssoProvider.domain,
      issuer: ssoProvider.issuer,
      protocol: sql<string>`case when ${ssoProvider.oidcConfig} is not null then 'OIDC' when ${ssoProvider.samlConfig} is not null then 'SAML' else '' end`,
    })
    .from(ssoProvider)
    .where(eq(ssoProvider.organizationId, organizationId))
    .orderBy(asc(ssoProvider.domain))
}
