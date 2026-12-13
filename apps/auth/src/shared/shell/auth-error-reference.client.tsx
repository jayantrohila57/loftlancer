"use client"

import { Button } from "@packages/ui/components/button"
import { Check, Copy, Mail } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { useAuthSupportEmail } from "./auth-support-email.client"

export function AuthErrorReference({ digest }: { readonly digest?: string }) {
  const t = useTranslations("routeBoundaries")
  const [copied, setCopied] = useState(false)
  const supportEmail = useAuthSupportEmail()

  // Only expose a short identifier, never the error message or request data.
  const reference =
    digest && /^[a-zA-Z0-9_-]{1,128}$/.test(digest) ? digest : undefined

  async function copyReference() {
    if (!reference) return
    try {
      await navigator.clipboard.writeText(reference)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
      {reference ? (
        <>
          <span>
            {t("errorReference")}{" "}
            <code className="text-foreground select-all">{reference}</code>
          </span>
          <Button
            onClick={copyReference}
            size="sm"
            type="button"
            variant="ghost"
          >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? t("referenceCopied") : t("copyReference")}
          </Button>
        </>
      ) : null}
      {supportEmail ? (
        <Button
          render={
            <a
              href={`mailto:${supportEmail}?${new URLSearchParams({ subject: t("reportSubject"), body: t("reportBody", { reference: reference ?? t("referenceUnavailable") }) }).toString()}`}
            />
          }
          size="sm"
          variant="ghost"
        >
          <Mail aria-hidden />
          {t("reportError")}
        </Button>
      ) : (
        <span>{t("reportUnavailable")}</span>
      )}
    </div>
  )
}
