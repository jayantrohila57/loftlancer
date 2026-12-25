"use client"

import { toastManager } from "@packages/ui/components/toast"
import { useTranslations } from "next-intl"
import { readCheckEmailAddress } from "../../../../utils/auth.check-email-address"
import { useAuthLocale } from "../../../hooks/auth.locale.client"
import { api } from "./auth.api"
import { useAuthSignInPaths } from "./auth.sign-in-paths.client"

export interface AuthMagicLinkSignInState {
  readonly onSubmit: (email: string) => Promise<void>
}

export function useAuthMagicLinkSignIn(): AuthMagicLinkSignInState {
  const t = useTranslations("ui")
  const locale = useAuthLocale()
  const { callbackURL, checkEmailURL, errorCallbackURL, newUserCallbackURL } =
    useAuthSignInPaths()
  const magicLink = api.auth.useMagicLinkSignIn()

  async function onSubmit(email: string) {
    const normalized = readCheckEmailAddress(email)
    if (!normalized) throw new Error(t("signInEmailInvalid"))
    await magicLink.mutateAsync({
      callbackURL,
      email: normalized,
      errorCallbackURL,
      locale,
      newUserCallbackURL,
    })
    window.location.assign(checkEmailURL(normalized))
    toastManager.add({ title: t("checkYourEmail"), type: "success" })
  }

  return { onSubmit }
}
