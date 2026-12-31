"use client"

import { LoftlancerForm } from "@features/form/composition"
import { authClient } from "@packages/better-auth/client"
import {
  Alert,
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
import {
  canManageElevatedOrganizationMembers,
  isOrganizationAdminRole,
} from "../../../utils/org.member-role"
import { isInvitationAcceptable } from "../../../utils/validation/org.invitation-role"
import {
  useOrgActiveMemberRole,
  useOrgSessionActiveId,
} from "../../hooks/org.session.client"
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
  if (value === "admin") return t("organizationRoleAdmin")
  if (value === "manager") return t("organizationRoleManager")
  if (value === "member") return t("organizationRoleMember")
  return value
}

export const STUDIO_ONBOARDING_INVITE_FORM_ID = "studio-onboarding-invite-form"

function OrgOrganizationInvitationsBody({
  organizationId: expectedOrganizationId,
  organizationRole,
  formId,
  hideInviteSubmit,
  onInviteSent,
  view = "all",
}: {
  readonly organizationId?: string
  readonly organizationRole?: string
  readonly formId?: string
  readonly hideInviteSubmit?: boolean
  readonly onInviteSent?: () => void | Promise<void>
  readonly view?: "all" | "invite" | "pending"
}) {
  const t = useTranslations("ui")
  const activeId = useOrgSessionActiveId()
  const organizationId = expectedOrganizationId ?? activeId
  const { role: activeRole } = useOrgActiveMemberRole()
  const role = organizationRole ?? activeRole
  const allowAdmin = Boolean(role && canManageElevatedOrganizationMembers(role))
  const inviteSchema = useMemo(() => createOrganizationInviteFormSchema(t), [t])
  const [invitations, setInvitations] = useState<PendingInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!organizationId) return
    setLoading(true)
    try {
      const result = await authClient.organization.listInvitations({
        query: { organizationId },
      })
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
  }, [t, organizationId])

  useEffect(() => {
    load().catch(() => setError(t("invitationsLoadError")))
  }, [load, t])

  async function sendInvite(values: OrganizationInviteFormValues) {
    if (!organizationId || (values.role === "admin" && !allowAdmin)) return
    try {
      await toastManager.promise(
        (async () => {
          const result = await authClient.organization.inviteMember({
            email: values.email.trim().toLowerCase(),
            organizationId,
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
    if (
      !organizationId ||
      (!allowAdmin && isOrganizationAdminRole(invitation.role ?? ""))
    )
      return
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
    if (
      !organizationId ||
      (!allowAdmin && isOrganizationAdminRole(invitation.role ?? ""))
    )
      return
    setBusyId(invitation.id)
    try {
      await toastManager.promise(
        (async () => {
          const role =
            invitation.role?.split(",").map((part) => part.trim())[0] ??
            "member"
          const result = await authClient.organization.inviteMember({
            email: invitation.email,
            organizationId,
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
            <LoftlancerForm
              variant="embedded"
              formId={formId}
              schema={inviteSchema}
              defaultValues={{ email: "", role: "member" }}
              onSubmit={sendInvite}
            >
              <div className="space-y-3">
                <LoftlancerForm.Field
                  type="email"
                  name="email"
                  label={t("organizationInviteEmail")}
                />
                <LoftlancerForm.Field
                  type="select"
                  name="role"
                  label={t("organizationInviteRole")}
                  options={[
                    { value: "member", label: t("organizationRoleMember") },
                    { value: "manager", label: t("organizationRoleManager") },
                    ...(allowAdmin
                      ? [{ value: "admin", label: t("organizationRoleAdmin") }]
                      : []),
                  ]}
                />
                {hideInviteSubmit ? null : (
                  <LoftlancerForm.Actions>
                    <LoftlancerForm.Submit
                      aria-label={t("onboardingSendInvitation")}
                      pendingChildren={t("organizationInviteSending")}
                    >
                      {t("onboardingSendInvitation")}
                    </LoftlancerForm.Submit>
                  </LoftlancerForm.Actions>
                )}
              </div>
            </LoftlancerForm>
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
                    className="my-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex sm:flex-nowrap"
                    role="group"
                  >
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Building2 aria-hidden className="size-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <AlertTitle className="break-all">
                        {invitation.email}
                      </AlertTitle>
                      <AlertDescription className="mt-1 text-sm">
                        {formatInvitationRoleLabel(invitation.role, t)}
                      </AlertDescription>
                    </div>
                    {!actionable ? (
                      <Badge variant="secondary">
                        {t("organizationInvitationExpired")}
                      </Badge>
                    ) : null}
                    <div className="col-span-2 flex flex-wrap justify-end gap-2 sm:ms-auto sm:shrink-0">
                      <Button
                        variant="outline"
                        disabled={
                          busyId !== null ||
                          (!allowAdmin &&
                            isOrganizationAdminRole(invitation.role ?? ""))
                        }
                        onClick={() => {
                          resendInvite(invitation).catch(() =>
                            setError(t("organizationInvitationResendError"))
                          )
                        }}
                      >
                        {t("organizationInvitationResend")}
                      </Button>
                      <Button
                        variant="outline"
                        disabled={
                          busyId !== null ||
                          (!allowAdmin &&
                            isOrganizationAdminRole(invitation.role ?? ""))
                        }
                        onClick={() => {
                          cancelInvite(invitation).catch(() =>
                            setError(t("organizationInvitationCancelError"))
                          )
                        }}
                      >
                        {t("organizationInvitationCancel")}
                      </Button>
                    </div>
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
  organizationId: expectedOrganizationId,
  organizationRole,
  formId,
  hideInviteSubmit,
  onInviteSent,
  view = "all",
}: {
  readonly organizationId?: string
  readonly organizationRole?: string
  readonly formId?: string
  readonly hideInviteSubmit?: boolean
  readonly onInviteSent?: () => void | Promise<void>
  readonly view?: "all" | "invite" | "pending"
} = {}) {
  return (
    <OrgInvitationAccessGate
      organizationId={expectedOrganizationId}
      organizationRole={organizationRole}
    >
      <OrgOrganizationInvitationsBody
        organizationId={expectedOrganizationId}
        organizationRole={organizationRole}
        formId={formId}
        hideInviteSubmit={hideInviteSubmit}
        onInviteSent={onInviteSent}
        view={view}
      />
    </OrgInvitationAccessGate>
  )
}
