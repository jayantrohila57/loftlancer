"use client"

import { useController, useFormKitPending } from "@features/form-kit"
import { Field, FieldError, FieldLabel } from "@packages/ui/components/field"
import { Input } from "@packages/ui/components/input"
import { useTranslations } from "next-intl"

import { authSignInLayout } from "../auth.sign-in-layout"

export function AuthMagicLinkEmailInput() {
  const t = useTranslations("ui")

  const pending = useFormKitPending()
  const { field, fieldState } = useController<{ email: string }>({
    name: "email",
  })
  const error = fieldState.error?.message

  return (
    <Field
      className={authSignInLayout.magicLink.field}
      invalid={Boolean(error)}
    >
      <FieldLabel htmlFor="auth-magic-link-email">{t("email")}</FieldLabel>
      <Input
        autoComplete="email"
        disabled={pending}
        id="auth-magic-link-email"
        name={field.name}
        onChange={field.onChange}
        onBlur={field.onBlur}
        ref={field.ref}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? "auth-magic-link-email-error" : undefined}
        required
        size="lg"
        type="email"
        value={field.value}
      />
      {error ? (
        <FieldError id="auth-magic-link-email-error" match>
          {error}
        </FieldError>
      ) : null}
    </Field>
  )
}
