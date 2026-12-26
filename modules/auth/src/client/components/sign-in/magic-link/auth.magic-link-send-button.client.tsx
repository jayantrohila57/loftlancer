"use client"

import { useFormKitPending, useWatch } from "@features/form-kit"
import { Button } from "@packages/ui/components/button"
import { useTranslations } from "next-intl"

import { readCheckEmailAddress } from "../../../../utils/auth.check-email-address"
import { AuthMailIcon } from "../icons/auth.mail-icon.client"

export function AuthMagicLinkSendButton() {
  const t = useTranslations("ui")

  const pending = useFormKitPending()
  const email = useWatch<{ email: string }, "email">({ name: "email" })
  const canSend = Boolean(readCheckEmailAddress(email))

  return (
    <Button
      className="w-full"
      disabled={!canSend || pending}
      loading={pending}
      type="submit"
    >
      <AuthMailIcon className="size-4" />
      {t("emailMeALink")}
    </Button>
  )
}
