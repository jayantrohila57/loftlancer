"use client"

import { useFormKitPending } from "@features/form-kit"
import { Button } from "@packages/ui/components/button"
import { Spinner } from "@packages/ui/components/spinner"
import { useTranslations } from "next-intl"

export function AuthSsoSubmitButton() {
  const t = useTranslations("ui")
  const pending = useFormKitPending()

  return (
    <Button className="w-full" disabled={pending} size="lg" type="submit">
      {pending ? (
        <>
          <Spinner className="size-4" />
          {t("redirectingToSso")}
        </>
      ) : (
        t("continueWithSso")
      )}
    </Button>
  )
}
