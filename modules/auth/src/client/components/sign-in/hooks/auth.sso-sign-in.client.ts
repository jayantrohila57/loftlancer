"use client"

import { toastManager } from "@packages/ui/components/toast"
import { useTranslations } from "next-intl"

import { api } from "./auth.api"
import { useAuthSignInPaths } from "./auth.sign-in-paths.client"

export interface AuthSsoSignInState {
  readonly onSubmit: (email: string) => Promise<void>
}

export function useAuthSsoSignIn(): AuthSsoSignInState {
  const t = useTranslations("ui")
  const { callbackURL, errorCallbackURL } = useAuthSignInPaths()
  const ssoSignIn = api.auth.useSsoSignIn()

  async function onSubmit(email: string) {
    await ssoSignIn.mutateAsync({
      callbackURL,
      email: email.trim(),
      errorCallbackURL,
    })
    toastManager.add({ title: t("redirectingToSso"), type: "success" })
  }

  return { onSubmit }
}
