"use client"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { useRouter } from "@/shared/i18n/studio.i18n"
import { studioOrgPath } from "@/shared/org/studio-org.paths"
import { completeJoinOnboarding } from "./studio-onboarding.actions.server"

export function StudioOnboardingJoinFinish({
  organizations,
}: {
  organizations: readonly { id: string; name: string; slug: string }[]
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const router = useRouter()
  const [selected, setSelected] = useState(organizations[0]?.id ?? "")
  const [busy, setBusy] = useState(false)
  async function finish() {
    setBusy(true)
    try {
      const result = await completeJoinOnboarding(locale, selected)
      router.replace(studioOrgPath(result.slug))
    } catch {
      toastManager.add({ title: t("operationFailed"), type: "error" })
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      id="join-onboarding-finish"
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy && selected) void finish()
      }}
    >
      <div className="space-y-2">
        <h2 className="text-base font-semibold">
          {organizations.length === 1
            ? t("joinFinishSingleTitle")
            : t("joinFinishTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {organizations.length === 1
            ? t("joinFinishSingleDescription")
            : t("joinFinishDescription")}
        </p>
      </div>
      {organizations.length === 1 ? (
        <div className="mt-5 rounded-lg border p-4 text-sm font-medium">
          {organizations[0]?.name}
        </div>
      ) : (
        <fieldset className="mt-5 space-y-2">
          <legend className="sr-only">{t("joinFinishTitle")}</legend>
          {organizations.map((org) => (
            <label
              key={org.id}
              className="flex items-center gap-3 rounded-lg border p-4"
            >
              <input
                type="radio"
                name="organization"
                value={org.id}
                checked={selected === org.id}
                onChange={() => setSelected(org.id)}
              />
              <span>{org.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <input type="hidden" name="selectedOrganization" value={selected} />
    </form>
  )
}
