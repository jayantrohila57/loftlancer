"use client"

import { FormKit } from "@features/form"
import { authClient } from "@packages/better-auth/client"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@packages/ui/components/alert"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@packages/ui/components/frame"
import Shell from "@packages/ui/components/shell"
import { toastManager } from "@packages/ui/components/toast"
import { Building2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useMemo, useState } from "react"

import { formatOrgClientError } from "../../../utils/org.client-error"
import { isInvitationAcceptable } from "../../../utils/validation/org.invitation-role"
import { OrgInvitationAccessGate } from "./org.invitation-access-gate.client"
import type { OrganizationInviteFormValues } from "./org.organization-invitations.schema.client"
import { createOrganizationInviteFormSchema } from "./org.organization-invitations.schema.client"

type PendingInvitation = {
  id: string
  email: string
  role?: string | null
  status?: string
  expiresAt: Date | string
}

type UiTranslate = ReturnType<typeof useTranslations<"ui">>

function formatInvitationRoleLabel(
  role: string | null | undefined,
  t: UiTranslate
) {
  const value = role?.split(",").map((part) => part.trim())[0] ?? "member"
  if (value === "manager") return t("organizationRoleManager")
  if (value === "member") return t("organizationRoleMember")
  return value
}

export const STUDIO_ONBOARDING_INVITE_FORM_ID = "studio-onboarding-invite-form"

function OrgOrganizationInvitationsBody({
  formId,
  hideInviteSubmit,
  onInviteSent,
  view = "all",
}: {
  readonly formId?: string
  readonly hideInviteSubmit?: boolean
  readonly onInviteSent?: () => void | Promise<void>
  readonly view?: "all" | "invite" | "pending"
}) {
  const t = useTranslations("ui")
  const inviteSchema = useMemo(() => createOrganizationInviteFormSchema(t), [t])
  const [invitations, setInvitations] = useState<PendingInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const result = await authClient.organization.listInvitations()
      if (result.error) {
        throw new Error(
          formatOrgClientError(result.error, {
            fallback: t("invitationsLoadError"),
            limitMessage: t("organizationCreateLimitReached"),
            slugTakenMessage: t("organizationSlugAlreadyTaken"),
          })
        )
      }
      const pending = (result.data ?? []).filter(
        (item: PendingInvitation) => (item.status ?? "pending") === "pending"
      )
      setInvitations(pending)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : t("invitationsLoadError"))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load().catch(() => setError(t("invitationsLoadError")))
  }, [load, t])

  async function sendInvite(values: OrganizationInviteFormValues) {
    try {
      await toastManager.promise(
        (async () => {
          const result = await authClient.organization.inviteMember({
            email: values.email.trim().toLowerCase(),
            role: values.role,
          })
          if (result.error) {
            throw new Error(
              formatOrgClientError(result.error, {
                fallback: t("organizationInviteSendError"),
                limitMessage: t("organizationCreateLimitReached"),
                slugTakenMessage: t("organizationSlugAlreadyTaken"),
              })
            )
          }
          await load()
          await onInviteSent?.()
        })(),
        {
          error: t("organizationInviteSendError"),
          loading: t("organizationInviteSending"),
          success: t("organizationInviteSent"),
        }
      )
    } catch {
      // Toast reports failure; form stays editable.
    }
  }

  async function cancelInvite(invitation: PendingInvitation) {
    setBusyId(invitation.id)
    try {
      await toastManager.promise(
        (async () => {
          const result = await authClient.organization.cancelInvitation({
            invitationId: invitation.id,
          })
          if (result.error) {
            throw new Error(
              result.error.message || t("organizationInvitationCancelError")
            )
          }
          await load()
        })(),
        {
          error: t("organizationInvitationCancelError"),
          loading: t("organizationInvitationCanceling"),
          success: t("organizationInvitationCanceled"),
        }
      )
    } catch {
      // Toast reports failure.
    } finally {
      setBusyId(null)
    }
  }

  async function resendInvite(invitation: PendingInvitation) {
    setBusyId(invitation.id)
    try {
      await toastManager.promise(
        (async () => {
          const role =
            invitation.role?.split(",").map((part) => part.trim())[0] ??
            "member"
          const result = await authClient.organization.inviteMember({
            email: invitation.email,
            resend: true,
            role,
          })
          if (result.error) {
            throw new Error(
              formatOrgClientError(result.error, {
                fallback: t("organizationInvitationResendError"),
                limitMessage: t("organizationCreateLimitReached"),
                slugTakenMessage: t("organizationSlugAlreadyTaken"),
              })
            )
          }
          await load()
        })(),
        {
          error: t("organizationInvitationResendError"),
          loading: t("organizationInvitationResending"),
          success: t("organizationInvitationResent"),
        }
      )
    } catch {
      // Toast reports failure.
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Shell.Section variant="dashboard" className="flex flex-col gap-4">
      {view !== "pending" ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>{t("organizationInviteMemberTitle")}</FrameTitle>
            <FrameDescription>
              {t("organizationInvitationsManageDescription")}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            <FormKit
              variant="embedded"
              formId={formId}
              schema={inviteSchema}
              defaultValues={{ email: "", role: "member" }}
              onSubmit={sendInvite}
            >
              <FormKit.Section
                title={t("organizationInviteMemberTitle")}
                description={t("organizationInvitationsManageDescription")}
              >
                <FormKit.Field
                  type="email"
                  name="email"
                  label={t("organizationInviteEmail")}
                />
                <FormKit.Field
                  type="select"
                  name="role"
                  label={t("organizationInviteRole")}
                  options={[
                    { value: "member", label: t("organizationRoleMember") },
                    { value: "manager", label: t("organizationRoleManager") },
                  ]}
                />
                {hideInviteSubmit ? null : (
                  <FormKit.Actions>
                    <FormKit.Submit />
                  </FormKit.Actions>
                )}
              </FormKit.Section>
            </FormKit>
          </FramePanel>
        </Frame>
      ) : null}
      {view !== "invite" ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>{t("organizationPendingInvitationsTitle")}</FrameTitle>
            <FrameDescription>
              {t("organizationInvitationsSummary")}
            </FrameDescription>
          </FrameHeader>
          <FramePanel>
            {loading ? (
              <p className="text-sm text-muted-foreground">{t("loading")}</p>
            ) : null}
            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
            {!loading && !error && invitations.length === 0 ? (
              <div className="flex min-h-48 items-center justify-center">
                <div className="max-w-sm text-center">
                  <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Building2 aria-hidden className="size-6" />
                  </div>
                  <p className="font-medium">
                    {t("organizationPendingInvitationsTitle")}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("organizationNoPendingInvitations")}
                  </p>
                </div>
              </div>
            ) : null}
            {!loading &&
              invitations.map((invitation) => {
                const actionable = isInvitationAcceptable({
                  expiresAt: invitation.expiresAt,
                  status: invitation.status ?? "pending",
                })
                return (
                  <Alert
                    key={invitation.id}
                    className="my-2 flex flex-wrap items-center gap-3 sm:flex-nowrap"
                  >
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Building2 aria-hidden className="size-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <AlertTitle>{invitation.email}</AlertTitle>
                      <AlertDescription className="mt-1 text-sm">
                        {formatInvitationRoleLabel(invitation.role, t)}
                      </AlertDescription>
                    </div>
                    {!actionable ? (
                      <Badge variant="secondary">
                        {t("organizationInvitationExpired")}
                      </Badge>
                    ) : null}
                    <AlertAction className="ms-auto mt-0 flex shrink-0 gap-2">
                      <Button
                        variant="outline"
                        disabled={!actionable || busyId !== null}
                        onClick={() => {
                          resendInvite(invitation).catch(() =>
                            setError(t("organizationInvitationResendError"))
                          )
                        }}
                      >
                        {t("organizationInvitationResend")}
                      </Button>
                    </AlertAction>
                    <Button
                      variant="outline"
                      disabled={busyId !== null}
                      onClick={() => {
                        cancelInvite(invitation).catch(() =>
                          setError(t("organizationInvitationCancelError"))
                        )
                      }}
                    >
                      {t("organizationInvitationCancel")}
                    </Button>
                  </Alert>
                )
              })}
          </FramePanel>
        </Frame>
      ) : null}
    </Shell.Section>
  )
}

export function OrgOrganizationInvitationsScreen({
  formId,
  hideInviteSubmit,
  onInviteSent,
  view = "all",
}: {
  readonly formId?: string
  readonly hideInviteSubmit?: boolean
  readonly onInviteSent?: () => void | Promise<void>
  readonly view?: "all" | "invite" | "pending"
} = {}) {
  return (
    <OrgInvitationAccessGate>
      <OrgOrganizationInvitationsBody
        formId={formId}
        hideInviteSubmit={hideInviteSubmit}
        onInviteSent={onInviteSent}
        view={view}
      />
    </OrgInvitationAccessGate>
  )
}
