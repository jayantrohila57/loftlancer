"use client"

import { useShellNavigation } from "@features/shell"
import { Button } from "@packages/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@packages/ui/components/empty"
import { Spinner } from "@packages/ui/components/spinner"
import { Mail } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { orgRoleHasPermission } from "../../../shared/org.organization-access-control"
import {
  useOrgActiveMemberRole,
  useOrgSessionActiveId,
  useOrgSessionActiveIdPending,
} from "../../hooks/org.session.client"

export function OrgInvitationAccessGate(props: {
  children: ReactNode
  organizationId?: string
  organizationRole?: string
}) {
  const t = useTranslations("ui")
  const { Link } = useShellNavigation()
  const activeId = useOrgSessionActiveId()
  const activeIdPending = useOrgSessionActiveIdPending()
  const active = useOrgActiveMemberRole()
  const organizationId = props.organizationId ?? activeId
  const role = props.organizationRole ?? active.role
  const rolePending = props.organizationRole ? false : active.isPending

  // Auth and organization data hydrate independently. Do not render a false
  // no-organization or permission state while either lookup is still pending.
  if ((!props.organizationId && activeIdPending) || rolePending) {
    return (
      <div
        className="flex min-h-24 items-center justify-center gap-2 text-sm text-muted-foreground"
        role="status"
      >
        <Spinner aria-hidden />
        {t("loading")}
      </div>
    )
  }

  if (!organizationId) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Mail />
          </EmptyMedia>
          <EmptyTitle>
            {t("organizationInvitationsNoActiveOrgTitle")}
          </EmptyTitle>
          <EmptyDescription>
            {t("organizationInvitationsNoActiveOrgDescription")}
          </EmptyDescription>
        </EmptyHeader>
        <Button render={<Link href="/organizations/list" />}>
          {t("organizations")}
        </Button>
      </Empty>
    )
  }

  if (!role || !orgRoleHasPermission(role, "invitationsManage")) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Mail />
          </EmptyMedia>
          <EmptyTitle>{t("organizationInvitationsOwnerOnlyTitle")}</EmptyTitle>
          <EmptyDescription>
            {t("organizationInvitationsOwnerOnlyDescription")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return props.children
}
