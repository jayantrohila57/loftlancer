"use client"

import { FormKit } from "@features/form-kit"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"

import { authSignInLayout } from "../auth.sign-in-layout"
import { AuthSsoDomainHint } from "./auth.sso-domain-hint.client"
import { AuthSsoEmailInput } from "./auth.sso-email-input.client"
import {
  AuthSsoSignInProvider,
  useAuthSsoSignInContext,
} from "./auth.sso-sign-in.context.client"
import { AuthSsoSubmitButton } from "./auth.sso-submit-button.client"

function AuthSsoSignInFormFields() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const { onSubmit } = useAuthSsoSignInContext()

  const schema = z.object({
    email: z.email({
      pattern: z.regexes.html5Email,
      error: t("signInEmailInvalid"),
    }),
  })
  return (
    <FormKit
      className={authSignInLayout.magicLink.form}
      lang={locale}
      schema={schema}
      defaultValues={{ email: "" }}
      fallbackError={t("couldNotStartSso")}
      onSubmit={({ email }) => onSubmit(email)}
    >
      <AuthSsoEmailInput />
      <AuthSsoDomainHint />
      <AuthSsoSubmitButton />
    </FormKit>
  )
}

export function AuthSsoSignInForm() {
  return (
    <AuthSsoSignInProvider>
      <AuthSsoSignInFormFields />
    </AuthSsoSignInProvider>
  )
}
