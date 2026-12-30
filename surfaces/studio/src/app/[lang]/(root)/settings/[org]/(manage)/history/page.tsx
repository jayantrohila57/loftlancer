import { listManagementHistory } from "@modules/org/server"
import { ShellAccountFrame, ShellAccountFrameSection } from "@modules/shell"
import type { OrganizationManagementAction } from "@packages/drizzle/schema"
import { Button } from "@packages/ui/components/button"
import { getFormatter } from "next-intl/server"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { Link } from "@/shared/i18n/studio.i18n"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { studioSettingsPath } from "@/shared/org/studio-org.paths"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../../../../../../auth/src/shared/api/app-read.server"

const labels = {
  "organization.created": "orgHistoryCreated",
  "organization.identity.updated": "orgHistoryIdentity",
  "organization.profile.updated": "orgHistoryProfile",
  "organization.ownership.transferred": "orgHistoryTransfer",
  "organization.member.role.updated": "orgHistoryMemberRole",
  "organization.member.removed": "orgHistoryMemberRemove",
  "organization.invitation.created": "orgHistoryInvite",
  "organization.invitation.accepted": "orgHistoryAccept",
  "organization.invitation.declined": "orgHistoryDecline",
  "organization.invitation.canceled": "orgHistoryCancel",
  "organization.join_request.approved": "orgHistoryApproveRequest",
  "organization.join_request.declined": "orgHistoryDeclineRequest",
} as const satisfies Record<OrganizationManagementAction, string>

export default async function StudioOrganizationHistoryPage({
  params,
  searchParams,
}: OrgPageProps & { searchParams: Promise<{ page?: string }> }) {
  const { lang, org } = await params
  const { organization, session } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canEditGeneral)
    return <StudioUnauthorized params={params} />
  const raw = Number((await searchParams).page ?? "1")
  const requested =
    Number.isSafeInteger(raw) && raw > 0 ? Math.min(raw, 10000) : 1
  const t = await getServerTranslations(params, "ui")
  const history = usesUnifiedAppApi()
    ? await readAppApi<Awaited<ReturnType<typeof listManagementHistory>>>(
        "management-history",
        { organizationId: organization.id, page: String(requested) }
      )
    : await listManagementHistory({
        organizationId: organization.id,
        actorUserId: session.user.id,
        page: requested,
      })
  const { total, page, pageSize } = history
  const events = history.events.map((event) => ({
    ...event,
    occurredAt: new Date(event.occurredAt),
  }))
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const href = (value: number) =>
    `${studioSettingsPath(org, "/history")}?page=${value}`
  const fmt = await getFormatter()
  return (
    <ShellAccountFrame>
      <ShellAccountFrameSection
        title={t("organizationManagementHistory")}
        description={t("organizationManagementHistoryDescription")}
      >
        {events.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {t("organizationManagementHistoryEmpty")}
          </p>
        ) : (
          <ul className="divide-y">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">{t(labels[event.action])}</p>
                  <p className="text-sm text-muted-foreground">
                    {event.actorName ?? t("organizationNameUnavailable")}
                  </p>
                  {event.subjectName &&
                  (event.action === "organization.ownership.transferred" ||
                    event.action === "organization.member.role.updated" ||
                    event.action === "organization.member.removed") ? (
                    <p className="text-sm text-muted-foreground">
                      {t("orgHistorySubject", { name: event.subjectName })}
                    </p>
                  ) : null}
                  {event.previousRole && event.nextRole ? (
                    <p className="text-xs text-muted-foreground">
                      {`${event.previousRole} → ${event.nextRole}`}
                    </p>
                  ) : null}
                </div>
                <time
                  dateTime={event.occurredAt.toISOString()}
                  className="text-sm text-muted-foreground"
                >
                  {fmt.dateTime(event.occurredAt, {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                    timeZone: "UTC",
                    timeZoneName: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        )}
        {pages > 1 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
            <span className="text-sm text-muted-foreground">
              {t("organizationMemberPage", { page, total: pages })}
            </span>
            <div className="flex gap-2">
              {page > 1 ? (
                <Button
                  render={<Link href={href(page - 1)} />}
                  variant="outline"
                >
                  {t("previous")}
                </Button>
              ) : null}
              {page < pages ? (
                <Button
                  render={<Link href={href(page + 1)} />}
                  variant="outline"
                >
                  {t("next")}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </ShellAccountFrameSection>
    </ShellAccountFrame>
  )
}
