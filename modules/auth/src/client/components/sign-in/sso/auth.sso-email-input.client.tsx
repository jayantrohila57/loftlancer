"use client"

import { TextField } from "@features/field-kit/fields/text"
import { FormKit, useController, useFormKitPending } from "@features/form-kit"
import { useTranslations } from "next-intl"

import { authSignInLayout } from "../auth.sign-in-layout"

export function AuthSsoEmailInput() {
  const t = useTranslations("ui")
  const pending = useFormKitPending()
  const { field, fieldState } = useController<{ email: string }>({
    name: "email",
  })
  return (
    <TextField
      {...FormKit.bindField({ field, fieldState }, pending)}
      id="auth-sso-email"
      label={t("workEmail")}
      autoComplete="email"
      size="lg"
      required
      type="email"
      placeholder={t("workEmailPlaceholder")}
      className={authSignInLayout.magicLink.field}
    />
  )
}
