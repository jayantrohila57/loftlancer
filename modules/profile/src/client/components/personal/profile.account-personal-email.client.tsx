"use client"

import { FormKit } from "@features/form-kit"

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
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useRef } from "react"
import { z } from "zod"

import { profileChangeEmailInputSchema } from "../../../utils/validation/profile.validation.email"
import { useChangeAccountEmail } from "../../hooks/profile.hook.change-email"

/** Dialog is a sibling of the personal-details form, so its submit cannot bubble into profile save. */
export function ProfileAccountPersonalEmailChange({
  currentEmail,
  open,
  onOpenChange,
}: {
  readonly currentEmail: string
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const changeEmail = useChangeAccountEmail()
  const explicitEmailSubmit = useRef(false)
  const schema = z.object({
    newEmail: z
      .string()
      .transform((value) => value.trim().toLowerCase())
      .superRefine((value, ctx) => {
        if (!value || value === currentEmail.trim().toLowerCase()) {
          ctx.addIssue({ code: "custom", message: t("emailChangeSameAddress") })
        } else if (
          !profileChangeEmailInputSchema.shape.newEmail.safeParse(value).success
        ) {
          ctx.addIssue({ code: "custom", message: t("emailChangeFailed") })
        }
      }),
  })

  async function submit({ newEmail }: z.output<typeof schema>) {
    await changeEmail.mutateAsync(newEmail)
    toastManager.add({
      title: t("emailChangeVerificationSent"),
      type: "success",
    })
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup portalProps={{ keepMounted: true }}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("changeEmailDialogTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("changeEmailDialogDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <FormKit
          schema={schema}
          defaultValues={{ newEmail: currentEmail }}
          lang={locale}
          fallbackError={t("emailChangeFailed")}
          isPending={changeEmail.isPending}
          onSubmitCapture={(event) => {
            // Keep the original click-only confirmation; implicit Enter or a
            // bare submit cannot send a verification email.
            if (!explicitEmailSubmit.current || !open) {
              event.preventDefault()
              event.stopPropagation()
            }
            explicitEmailSubmit.current = false
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              event.target instanceof HTMLInputElement
            ) {
              event.preventDefault()
            }
          }}
          onSubmit={submit}
          className="flex min-h-0 flex-col"
        >
          {({ control, formState }) => {
            const pending = formState.isSubmitting || changeEmail.isPending
            return (
              <>
                <FormKit.Field
                  control={control}
                  name="newEmail"
                  render={({ field, fieldState }) => (
                    <Field invalid={Boolean(fieldState.error)}>
                      <FieldLabel htmlFor="profile-new-email">
                        {t("newEmailAddress")}
                      </FieldLabel>
                      <Input
                        id="profile-new-email"
                        type="email"
                        autoComplete="email"
                        disabled={pending}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                        aria-invalid={Boolean(fieldState.error) || undefined}
                        aria-describedby={
                          fieldState.error
                            ? "profile-new-email-error"
                            : undefined
                        }
                      />
                      {fieldState.error?.message ? (
                        <FieldError id="profile-new-email-error" match>
                          {fieldState.error.message}
                        </FieldError>
                      ) : null}
                    </Field>
                  )}
                />
                <AlertDialogFooter>
                  <AlertDialogClose
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        disabled={pending}
                      />
                    }
                  >
                    {t("cancel")}
                  </AlertDialogClose>
                  <Button
                    type="button"
                    disabled={pending}
                    onClick={(event) => {
                      if (!event.currentTarget.form || !open || pending) return
                      explicitEmailSubmit.current = true
                      try {
                        event.currentTarget.form.requestSubmit()
                      } finally {
                        explicitEmailSubmit.current = false
                      }
                    }}
                  >
                    {pending ? t("savingProfile") : t("changeEmailAddress")}
                  </Button>
                </AlertDialogFooter>
              </>
            )
          }}
        </FormKit>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
