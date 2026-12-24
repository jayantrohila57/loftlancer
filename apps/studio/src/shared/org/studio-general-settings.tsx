"use client"

import { authClient } from "@packages/better-auth/client"
import { Button } from "@packages/ui/components/button"
import { Input } from "@packages/ui/components/input"
import { Label } from "@packages/ui/components/label"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import type { FormEvent } from "react"
import { useState } from "react"
import {
  STUDIO_ORG_SLUG_MAX_LENGTH,
  STUDIO_ORG_SLUG_PATTERN,
} from "@/shared/org/studio-org.constants"
import {
  isReservedStudioOrgSlug,
  studioAbsolutePath,
  studioSettingsPath,
} from "@/shared/org/studio-org.paths"

export function StudioGeneralSettings({
  currentSlug,
  initialName,
  initialLogo,
  organizationId,
  canEdit,
}: {
  readonly currentSlug: string
  readonly initialName: string
  readonly initialLogo: string | null
  readonly organizationId: string
  readonly canEdit: boolean
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const [name, setName] = useState(initialName)
  const [logo, setLogo] = useState(initialLogo ?? "")
  const [slug, setSlug] = useState(currentSlug)
  const [busy, setBusy] = useState(false)

  async function saveIdentity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canEdit || !organizationId || busy) return
    const trimmedName = name.trim()
    const trimmedSlug = slug.trim().toLowerCase()
    if (
      trimmedName.length < 2 ||
      trimmedName.length > 100 ||
      !STUDIO_ORG_SLUG_PATTERN.test(trimmedSlug) ||
      trimmedSlug.length > STUDIO_ORG_SLUG_MAX_LENGTH ||
      isReservedStudioOrgSlug(trimmedSlug)
    ) {
      toastManager.add({ type: "error", title: t("organizationSlugInvalid") })
      return
    }
    if (
      logo.trim() &&
      (!URL.canParse(logo.trim()) || new URL(logo.trim()).protocol !== "https:")
    ) {
      toastManager.add({
        type: "error",
        title: t("organizationLogoInvalidUrl"),
      })
      return
    }
    setBusy(true)
    try {
      await toastManager.promise(
        (async () => {
          const result = await authClient.organization.update({
            organizationId,
            data: {
              name: trimmedName,
              slug: trimmedSlug,
              logo: logo.trim() || null,
            },
          })
          if (result.error) {
            throw new Error(
              result.error.message || t("organizationSettingsSaveError")
            )
          }
          window.location.assign(
            studioAbsolutePath(
              locale,
              studioSettingsPath(trimmedSlug, "/general")
            )
          )
        })(),
        {
          loading: t("organizationSettingsSaving"),
          success: t("organizationSettingsSaved"),
          error: (err: unknown) =>
            err instanceof Error
              ? err.message
              : t("organizationSettingsSaveError"),
        }
      )
    } catch {
      // Keep edits for retry after the failure toast.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <form className="flex max-w-lg flex-col gap-4" onSubmit={saveIdentity}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="org-name">{t("organizationName")}</Label>
          <Input
            id="org-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            disabled={!canEdit || busy}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="org-slug">{t("organizationSlug")}</Label>
          <p className="text-sm text-muted-foreground">
            {t("organizationSlugFieldDescription")}
          </p>
          <Input
            id="org-slug"
            maxLength={STUDIO_ORG_SLUG_MAX_LENGTH}
            value={slug}
            onChange={(event) => setSlug(event.target.value.toLowerCase())}
            disabled={!canEdit || busy}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="org-logo">{t("organizationLogoUrlFallback")}</Label>
          <p className="text-sm text-muted-foreground">
            {t("organizationLogoFieldDescription")}
          </p>
          <Input
            id="org-logo"
            type="url"
            value={logo}
            onChange={(event) => setLogo(event.target.value)}
            disabled={!canEdit || busy}
          />
        </div>
        {canEdit ? (
          <div>
            <Button
              type="submit"
              disabled={
                busy ||
                (name.trim() === initialName &&
                  slug.trim() === currentSlug &&
                  logo.trim() === (initialLogo ?? ""))
              }
            >
              {busy ? t("organizationSettingsSaving") : t("submit")}
            </Button>
          </div>
        ) : null}
      </form>
    </div>
  )
}
