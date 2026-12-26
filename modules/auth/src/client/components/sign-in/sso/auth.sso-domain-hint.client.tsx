"use client"

import { useWatch } from "@features/form-kit"
import { useTranslations } from "next-intl"

function readEmailDomain(email: string): string | null {
  const at = email.indexOf("@")
  if (at < 1) return null
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase()
  return domain.length > 0 ? domain : null
}

export function AuthSsoDomainHint() {
  const t = useTranslations("ui")
  const email = useWatch<{ email: string }, "email">({ name: "email" })
  const domain = readEmailDomain(email)
  if (!domain) return null

  return (
    <p className="text-sm text-muted-foreground" role="status">
      {t("enterpriseSsoDomainDiscovery", { domain })}
    </p>
  )
}
