"use client"

import { TextField } from "@features/field-kit/fields/text"
import { FormKit } from "@features/form-kit"
import { authClient } from "@packages/better-auth/client"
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
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { z } from "zod"
import { studioAbsolutePath } from "@/shared/org/studio-org.paths"

export function StudioDangerZone({
  organizationId,
  organizationSlug,
  isOwner,
}: {
  readonly organizationId: string
  readonly organizationSlug: string
  readonly isOwner: boolean
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const explicitDeleteSubmit = useRef(false)
  const [busy, setBusy] = useState(false)

  async function leave() {
    if (busy || isOwner) return
    setBusy(true)
    try {
      await toastManager.promise(
        (async () => {
          const result = await authClient.organization.leave({
            organizationId,
          })
          if (result.error) {
            throw new Error(
              result.error.message || t("couldNotLeaveOrganization")
            )
          }
          window.location.assign(studioAbsolutePath(locale, "/organizations"))
        })(),
        {
          loading: t("leavingOrganization"),
          success: t("organizationLeft"),
          error: (err: unknown) =>
            err instanceof Error ? err.message : t("couldNotLeaveOrganization"),
        }
      )
    } catch {
      setBusy(false)
    }
  }

  const deleteSchema = z.object({
    slugConfirm: z.literal(organizationSlug, {
      error: t("typeSlugToConfirm", { slug: organizationSlug }),
    }),
  })

  async function destroy({ slugConfirm }: z.output<typeof deleteSchema>) {
    if (!isOwner || !deleteOpen || busy || slugConfirm !== organizationSlug)
      return
    setBusy(true)
    try {
      const result = await authClient.organization.delete({ organizationId })
      if (result.error) {
        throw new Error(result.error.message || t("couldNotDeleteOrganization"))
      }
      toastManager.add({ type: "success", title: t("organizationDeleted") })
      window.location.assign(studioAbsolutePath(locale, "/organizations"))
    } catch (error) {
      setBusy(false)
      throw error
    }
  }

  return (
    <div className="flex max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h2 className="text-base font-medium">{t("leaveOrganization")}</h2>
        <p className="text-sm text-muted-foreground">
          {isOwner
            ? t("organizationOwnerLeaveBlocked")
            : t("leaveOrganizationDescription")}
        </p>
        <div>
          <Button
            type="button"
            variant="outline"
            disabled={busy || isOwner}
            onClick={() => setLeaveOpen(true)}
          >
            {t("leaveOrganization")}
          </Button>
        </div>
      </div>
      {isOwner ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-base font-medium">{t("deleteOrganization")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("deleteOrganizationDescription")}{" "}
            {t("organizationDeleteTeardownNotice")}
          </p>
          <div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
            >
              {t("deleteOrganization")}
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog open={leaveOpen} onOpenChange={setLeaveOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("leaveOrganization")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("leaveOrganizationConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose disabled={busy}>{t("cancel")}</AlertDialogClose>
            <Button type="button" disabled={busy} onClick={() => void leave()}>
              {busy ? t("leavingOrganization") : t("leaveOrganization")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteOrganization")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteOrganizationConfirm")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteOpen ? (
            <FormKit
              className="flex flex-col gap-4"
              lang={locale}
              schema={deleteSchema}
              defaultValues={{ slugConfirm: "" }}
              isPending={busy}
              fallbackError={t("couldNotDeleteOrganization")}
              mapServerError={(error) => ({
                form:
                  error instanceof Error
                    ? error.message
                    : t("couldNotDeleteOrganization"),
              })}
              onSubmitCapture={(event) => {
                // Typing Enter or submitting the form without the explicit delete
                // button must never execute the destructive action.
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
              onSubmit={destroy}
            >
              {({ control, watch, formState }) => (
                <>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-muted-foreground">
                      {t("typeSlugToConfirm", { slug: organizationSlug })}
                    </p>
                    <FormKit.Field
                      control={control}
                      name="slugConfirm"
                      render={({ field, fieldState }) => (
                        <TextField
                          {...FormKit.bindField(
                            { field, fieldState },
                            busy || formState.isSubmitting
                          )}
                          label={t("typeSlugToConfirm", {
                            slug: organizationSlug,
                          })}
                          hideLabel
                          autoComplete="off"
                        />
                      )}
                    />
                  </div>
                  <AlertDialogFooter>
                    <AlertDialogClose disabled={busy || formState.isSubmitting}>
                      {t("cancel")}
                    </AlertDialogClose>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={
                        busy ||
                        formState.isSubmitting ||
                        watch("slugConfirm") !== organizationSlug
                      }
                      onClick={(event) => {
                        if (
                          !event.currentTarget.form ||
                          !isOwner ||
                          !deleteOpen ||
                          busy ||
                          formState.isSubmitting ||
                          watch("slugConfirm") !== organizationSlug
                        )
                          return
                        explicitDeleteSubmit.current = true
                        try {
                          event.currentTarget.form.requestSubmit()
                        } finally {
                          explicitDeleteSubmit.current = false
                        }
                      }}
                    >
                      {busy || formState.isSubmitting
                        ? t("deletingOrganization")
                        : t("deleteOrganization")}
                    </Button>
                  </AlertDialogFooter>
                </>
              )}
            </FormKit>
          ) : null}
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  )
}
