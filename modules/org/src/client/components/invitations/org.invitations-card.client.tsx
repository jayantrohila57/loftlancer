"use client"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@packages/ui/components/alert"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import { Building2 } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import type { Invitation } from "./org.invitations-context.client"
import { useInvitations } from "./org.invitations-context.client"
export function InvitationCard({ invitation }: { invitation: Invitation }) {
  const t = useTranslations("ui")
  const format = useFormatter()
  const { busy, setDeclineTarget, setAcceptTarget, setError } = useInvitations()
  return (
    <Alert
      className="my-2 flex flex-wrap items-center gap-3 sm:flex-nowrap"
      role="group"
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Building2 aria-hidden="true" className="size-6" />
      </div>
      <div className="min-w-0 flex-1">
        <AlertTitle className="truncate">
          {invitation.organizationName || invitation.id}
        </AlertTitle>
        {invitation.description ? (
          <AlertDescription className="mt-1 text-sm">
            {invitation.description}
          </AlertDescription>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {invitation.organizationType ? (
            <Badge variant="secondary">
              {t(
                (
                  {
                    freelancer: "organizationTypeFreelancer",
                    studio: "organizationTypeStudio",
                    agency: "organizationTypeAgency",
                    company: "organizationTypeCompany",
                  } as const
                )[invitation.organizationType]
              )}
            </Badge>
          ) : null}
          {invitation.role ? (
            <Badge variant="secondary">
              {invitation.role
                .split(",")
                .map((role) => role.trim())
                .map((role) => {
                  const roleKeys = {
                    owner: "organizationRoleOwner",
                    admin: "organizationRoleAdmin",
                    manager: "organizationRoleManager",
                    member: "organizationRoleMember",
                  } as const
                  return role in roleKeys
                    ? t(roleKeys[role as keyof typeof roleKeys])
                    : role
                })
                .join(", ")}
            </Badge>
          ) : null}
          {invitation.createdAt &&
          !Number.isNaN(new Date(invitation.createdAt).getTime()) ? (
            <span className="text-xs text-muted-foreground">
              {t("invitationReceivedDate", {
                date: format.dateTime(new Date(invitation.createdAt), {
                  dateStyle: "medium",
                }),
              })}
            </span>
          ) : null}
        </div>
      </div>
      <AlertAction className="ms-auto mt-0 shrink-0">
        <Button
          variant="ghost"
          disabled={busy !== null}
          onClick={() => {
            setError(null)
            setDeclineTarget(invitation)
          }}
        >
          {t("declineInvitation")}
        </Button>
        <Button
          disabled={busy !== null}
          onClick={() => {
            setError(null)
            setAcceptTarget(invitation)
          }}
        >
          {t("acceptInvitation")}
        </Button>
      </AlertAction>
    </Alert>
  )
}
