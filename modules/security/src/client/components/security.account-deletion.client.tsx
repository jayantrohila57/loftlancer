"use client"

import { FormKit } from "@features/form-kit"
import { AuthSessionEndedNotice } from "@modules/auth"
import { ACCOUNT_DELETION_FRESH_SESSION_SECONDS } from "@modules/security/utils"
import { authClient } from "@packages/better-auth/client"
import { clientEnv } from "@packages/t3-env/client"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@packages/ui/components/alert-dialog"
import { Button } from "@packages/ui/components/button"
import { Field, FieldError, FieldLabel } from "@packages/ui/components/field"
import { Input } from "@packages/ui/components/input"
import { Skeleton } from "@packages/ui/components/skeleton"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { z } from "zod"
import { useSecurityAccountDeletionApi } from "../hooks/security.account-deletion.hooks"

function sessionIsFresh(createdAt: Date | string | undefined) {
  if (!createdAt) return false
  const created = new Date(createdAt).getTime()
  if (!Number.isFinite(created)) return false
  return Date.now() - created < ACCOUNT_DELETION_FRESH_SESSION_SECONDS * 1_000
}

export function SecurityAccountDeletionScreen() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const { data: session, isPending } = authClient.useSession()
  const deleteAccount = useSecurityAccountDeletionApi.useDelete()
  const deletionStatus = useSecurityAccountDeletionApi.useStatus(
    session?.user.id
  )
  const blockers = deletionStatus.data?.blockers ?? []
  const deleteBlocked = blockers.length > 0
  const statusReady = deletionStatus.isSuccess && !deletionStatus.isFetching
  const [confirmOpen, setConfirmOpen] = useState(false)
  const explicitDeleteSubmit = useRef(false)
  const [, setFreshnessVersion] = useState(0)
  const email = session?.user.email ?? ""
  const confirmationSchema = z.object({
    confirmation: z
      .string()
      .trim()
      .refine((value) => value === email, {
        message: t("typeEmailToConfirm"),
      }),
  })
  const createdAt = session?.session.createdAt
  const fresh = sessionIsFresh(createdAt)

  useEffect(() => {
    if (!createdAt) return
    const expiresAt =
      new Date(createdAt).getTime() +
      ACCOUNT_DELETION_FRESH_SESSION_SECONDS * 1_000
    const remaining = expiresAt - Date.now()
    if (!Number.isFinite(remaining) || remaining <= 0) return
    const timer = window.setTimeout(
      () => setFreshnessVersion((value) => value + 1),
      remaining
    )
    return () => window.clearTimeout(timer)
  }, [createdAt])

  async function removeAccount({ confirmation }: { confirmation: string }) {
    if (
      !confirmOpen ||
      confirmation.trim() !== email ||
      deleteAccount.isPending ||
      deleteBlocked ||
      !statusReady
    )
      return
    if (!sessionIsFresh(createdAt)) {
      setFreshnessVersion((value) => value + 1)
      return
    }
    await deleteAccount.mutateAsync({})
    toastManager.add({ title: t("accountDeleted"), type: "success" })
    setConfirmOpen(false)
    const base = clientEnv.NEXT_PUBLIC_AUTH_APP_URL.replace(/\/$/, "")
    window.location.assign(`${base}/${locale}/sign-in`)
  }

  if (isPending) return <Skeleton className="h-32 w-full" />
  if (!session?.user) return <AuthSessionEndedNotice />

  return (
    <>
      <div className="min-w-0 space-y-4">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {t("deleteAccountSummary")}
          </p>
          <dl className="divide-y divide-border text-sm text-muted-foreground [&>div]:py-3">
            <div>
              <dt className="font-medium text-foreground">
                {t("deleteAccountRetainedTitle")}
              </dt>
              <dd>{t("deleteAccountRetainedAccountRow")}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">
                {t("deleteAccountRetainedActivity")}
              </dt>
              <dd>{t("deleteAccountRetainedActivityDetail")}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">
                {t("deleteAccountRetainedFiles")}
              </dt>
              <dd>{t("deleteAccountRetainedFilesDetail")}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">
                {t("deleteAccountRetainedAvatars")}
              </dt>
              <dd>{t("deleteAccountRetainedAvatarsDetail")}</dd>
            </div>
          </dl>
        </div>
        {deleteBlocked ? (
          <div className="space-y-3 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
            <p className="font-medium text-foreground">
              {t("deleteAccountOwnedOrgBlockerTitle")}
            </p>
            <p className="text-muted-foreground">
              {t("deleteAccountOwnedOrgBlockerDescription")}
            </p>
            <ul className="space-y-2">
              {blockers.map((org) => (
                <li key={org.organizationId}>
                  <a
                    className="font-medium text-foreground underline"
                    href={org.settingsPath}
                  >
                    {t("deleteAccountTransferOwnership", { name: org.name })}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {!fresh ? (
          <p
            role="status"
            className="text-sm text-amber-700 dark:text-amber-400"
          >
            {t("sessionNotFreshForDeletion")}
          </p>
        ) : null}
        {deletionStatus.isError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
          >
            {t("unableToLoadYourAccount")}
            <Button
              variant="outline"
              size="sm"
              onClick={() => void deletionStatus.refetch()}
            >
              {t("tryAgain")}
            </Button>
          </div>
        ) : null}
        <Button
          type="button"
          variant="destructive"
          loading={deletionStatus.isFetching}
          disabled={!fresh || deleteBlocked || !statusReady}
          onClick={() => setConfirmOpen(true)}
        >
          {t("deleteAccount")}
        </Button>
      </div>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!deleteAccount.isPending) setConfirmOpen(open)
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteAccountConfirm")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteAccountConfirmDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FormKit
            key={confirmOpen ? email : "closed"}
            lang={locale}
            className="[&>[data-slot=form-kit-error]]:px-4"
            schema={confirmationSchema}
            defaultValues={{ confirmation: "" }}
            isPending={deleteAccount.isPending}
            fallbackError={t("couldNotDeleteAccount")}
            mapServerError={(error) => ({
              form:
                error instanceof Error && /session/i.test(error.message)
                  ? t("sessionNotFreshForDeletion")
                  : error instanceof Error &&
                      /transfer ownership/i.test(error.message)
                    ? t("deleteAccountTransferRequired")
                    : t("couldNotDeleteAccount"),
            })}
            onSubmitCapture={(event) => {
              // An exact email is a prerequisite, not consent to delete. Only
              // activating the explicit delete button may submit this form.
              if (!explicitDeleteSubmit.current) {
                event.preventDefault()
                event.stopPropagation()
              }
              explicitDeleteSubmit.current = false
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                event.target instanceof HTMLInputElement
              ) {
                event.preventDefault()
              }
            }}
            onSubmit={removeAccount}
          >
            {({ control, formState, watch }) => {
              const confirmationMatches = watch("confirmation").trim() === email
              const pending = deleteAccount.isPending || formState.isSubmitting
              return (
                <>
                  <div className="space-y-2 px-4">
                    <FormKit.Field
                      control={control}
                      name="confirmation"
                      render={({ field, fieldState }) => (
                        <Field invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="delete-account-confirm">
                            {t("typeEmailToConfirm")}
                          </FieldLabel>
                          <Input
                            {...field}
                            id="delete-account-confirm"
                            autoComplete="off"
                            disabled={pending}
                            aria-invalid={fieldState.invalid || undefined}
                            aria-describedby={
                              fieldState.error?.message
                                ? "delete-account-confirm-error"
                                : undefined
                            }
                            placeholder={email}
                          />
                          {fieldState.error?.message ? (
                            <FieldError id="delete-account-confirm-error" match>
                              {fieldState.error.message}
                            </FieldError>
                          ) : null}
                        </Field>
                      )}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogClose disabled={pending}>
                      {t("cancel")}
                    </AlertDialogClose>
                    <Button
                      type="button"
                      variant="destructive"
                      loading={pending}
                      onClick={(event) => {
                        if (
                          !event.currentTarget.form ||
                          !confirmOpen ||
                          !confirmationMatches ||
                          !fresh ||
                          deleteBlocked ||
                          !statusReady ||
                          pending
                        )
                          return
                        explicitDeleteSubmit.current = true
                        try {
                          event.currentTarget.form.requestSubmit()
                        } finally {
                          explicitDeleteSubmit.current = false
                        }
                      }}
                      disabled={
                        !confirmationMatches ||
                        !fresh ||
                        deleteBlocked ||
                        !statusReady
                      }
                    >
                      {t("deleteAccount")}
                    </Button>
                  </AlertDialogFooter>
                </>
              )
            }}
          </FormKit>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  )
}
