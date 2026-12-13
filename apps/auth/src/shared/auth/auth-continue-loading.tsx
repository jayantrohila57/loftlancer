"use client"

import { Spinner } from "@packages/ui/components/spinner"
import { useTranslations } from "next-intl"

export function AuthContinueLoading() {
  const t = useTranslations("ui")
  return (
    <div
      className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-sm text-muted-foreground"
      role="status"
    >
      <Spinner aria-hidden />
      <span>{t("loading")}</span>
    </div>
  )
}
