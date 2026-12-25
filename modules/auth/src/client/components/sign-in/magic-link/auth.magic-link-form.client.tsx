"use client"

import { FormKit } from "@features/form-kit"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"

import { readCheckEmailAddress } from "../../../../utils/auth.check-email-address"

import { authSignInLayout } from "../auth.sign-in-layout"
import { AuthMagicLinkEmailInput } from "./auth.magic-link-email-input.client"
import { AuthMagicLinkSendButton } from "./auth.magic-link-send-button.client"
import {
  AuthMagicLinkSignInProvider,
  useAuthMagicLinkSignInContext,
} from "./auth.magic-link-sign-in.context.client"

function AuthMagicLinkFormFields() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const { onSubmit } = useAuthMagicLinkSignInContext()

  const schema = z.object({
    email: z
      .email({ pattern: z.regexes.html5Email, error: t("signInEmailInvalid") })
      .refine(
        (email) => Boolean(readCheckEmailAddress(email)),
        t("signInEmailInvalid")
      ),
  })
  return (
    <FormKit
      className={authSignInLayout.magicLink.form}
      lang={locale}
      schema={schema}
      defaultValues={{ email: "" }}
      fallbackError={t("couldNotSendMagicLink")}
      mapServerError={(error) => ({
        form:
          error instanceof Error ? error.message : t("couldNotSendMagicLink"),
      })}
      onSubmit={({ email }) => onSubmit(email)}
    >
      <AuthMagicLinkEmailInput />
      <AuthMagicLinkSendButton />
    </FormKit>
  )
}

export function AuthMagicLinkForm() {
  return (
    <AuthMagicLinkSignInProvider>
      <AuthMagicLinkFormFields />
    </AuthMagicLinkSignInProvider>
  )
}
