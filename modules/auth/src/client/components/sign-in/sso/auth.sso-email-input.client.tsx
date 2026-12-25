"use client"

import { useController, useFormKitPending } from "@features/form-kit"
import { Field, FieldError, FieldLabel } from "@packages/ui/components/field"
import { Input } from "@packages/ui/components/input"
import { useTranslations } from "next-intl"

import { authSignInLayout } from "../auth.sign-in-layout"

export function AuthSsoEmailInput() {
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
      <FieldLabel htmlFor="auth-sso-email">{t("workEmail")}</FieldLabel>
      <Input
        autoComplete="email"
        disabled={pending}
        id="auth-sso-email"
        name={field.name}
        onChange={field.onChange}
        onBlur={field.onBlur}
        ref={field.ref}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? "auth-sso-email-error" : undefined}
        placeholder={t("workEmailPlaceholder")}
        required
        size="lg"
        type="email"
        value={field.value}
      />
      {error ? (
        <FieldError id="auth-sso-email-error" match>
          {error}
        </FieldError>
      ) : null}
    </Field>
  )
}
