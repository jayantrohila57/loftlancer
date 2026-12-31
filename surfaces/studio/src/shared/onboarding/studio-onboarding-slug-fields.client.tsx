"use client"

import { slugPlugin } from "@features/field-kit/plugins/slug"
import type { FieldAsyncStatus } from "@features/form"
import { FormKit, useFormKitPending } from "@features/form-kit"
import { withClientRetry } from "@modules/auth"
import { organizationSlugFromName } from "@modules/org"
import { authClient } from "@packages/better-auth/client"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"
import { useFormContext, useWatch } from "react-hook-form"
import type { z } from "zod"
import type { studioOnboardingOrganizationSchema } from "@/shared/onboarding/studio-onboarding-organization-schema.client"
import {
  STUDIO_ORG_SLUG_MAX_LENGTH,
  STUDIO_ORG_SLUG_PATTERN,
} from "@/shared/org/studio-org.constants"
import { isReservedStudioOrgSlug } from "@/shared/org/studio-org.paths"

type StudioOnboardingOrganizationValues = z.infer<
  ReturnType<typeof studioOnboardingOrganizationSchema>
>

const SLUG_TAKEN_CODES = new Set([
  "ORGANIZATION_ALREADY_EXISTS",
  "ORGANIZATION_SLUG_ALREADY_TAKEN",
])

type SlugApiStatus = "idle" | "checking" | "available" | "taken" | "error"

function isStudioOnboardingSlugFormatValid(slug: string): boolean {
  const trimmed = slug.trim().toLowerCase()
  if (!trimmed) return false
  if (trimmed.length > STUDIO_ORG_SLUG_MAX_LENGTH) return false
  if (!STUDIO_ORG_SLUG_PATTERN.test(trimmed)) return false
  if (isReservedStudioOrgSlug(trimmed)) return false
  return true
}

function slugAvailabilityIconStatus(input: {
  readonly slug: string
  readonly apiStatus: SlugApiStatus
  readonly hasFormatError: boolean
}): FieldAsyncStatus {
  const trimmed = input.slug.trim()
  if (!trimmed) return "idle"
  if (input.hasFormatError || input.apiStatus === "taken") return "invalid"
  if (input.apiStatus === "checking") return "checking"
  if (input.apiStatus === "available") return "valid"
  return "idle"
}

export function StudioOnboardingSlugAutoFill() {
  const { control, getValues, setValue } =
    useFormContext<StudioOnboardingOrganizationValues>()
  const name = useWatch({ control, name: "name" })
  const lastAutoSlugRef = useRef("")

  useEffect(() => {
    const currentSlug = getValues("slug") ?? ""
    const wasAuto =
      currentSlug.length === 0 || currentSlug === lastAutoSlugRef.current
    if (!wasAuto) return
    const nameValue = String(name ?? "").trim()
    const next = nameValue ? organizationSlugFromName(nameValue) : ""
    lastAutoSlugRef.current = next
    if (currentSlug !== next) {
      setValue("slug", next, { shouldValidate: next.length > 0 })
    }
  }, [name, getValues, setValue])

  return null
}

export function StudioOnboardingSlugPreview() {
  const t = useTranslations("ui")
  const { control } = useFormContext<StudioOnboardingOrganizationValues>()
  const slug = useWatch({ control, name: "slug" })
  const value = String(slug ?? "").trim()
  if (!value) return null
  return (
    <p className="-mt-2 text-xs text-muted-foreground" aria-live="polite">
      {t("organizationSlugPreview", { slug: value })}
    </p>
  )
}

export function StudioOnboardingSlugField() {
  const t = useTranslations("ui")
  const pending = useFormKitPending()
  const { control, setError, clearErrors, trigger } =
    useFormContext<StudioOnboardingOrganizationValues>()
  const slug = useWatch({ control, name: "slug" })
  const slugValue = String(slug ?? "")
  const trimmedSlug = slugValue.trim().toLowerCase()
  const [apiStatus, setApiStatus] = useState<SlugApiStatus>("idle")
  const requestIdRef = useRef(0)
  const hadAvailabilityErrorRef = useRef(false)

  const passesClientRules = isStudioOnboardingSlugFormatValid(slugValue)
  const hasFormatError = trimmedSlug.length > 0 && !passesClientRules

  const asyncStatus = slugAvailabilityIconStatus({
    slug: slugValue,
    apiStatus,
    hasFormatError,
  })

  const asyncStatusLabels = {
    checking: t("checkingOrganizationSlug"),
    valid: t("organizationSlugAvailable"),
    invalid: t("organizationSlugUnavailable"),
  }

  const clearSlugAvailabilityError = useCallback(() => {
    if (!hadAvailabilityErrorRef.current) return
    hadAvailabilityErrorRef.current = false
    clearErrors("slug")
    void trigger("slug")
  }, [clearErrors, trigger])

  useEffect(() => {
    const requestId = ++requestIdRef.current
    if (!trimmedSlug || !passesClientRules) {
      setApiStatus("idle")
      clearSlugAvailabilityError()
      return
    }

    clearSlugAvailabilityError()
    setApiStatus("checking")
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const result = (await withClientRetry(() =>
            authClient.organization.checkSlug({ slug: trimmedSlug })
          )) as Awaited<ReturnType<typeof authClient.organization.checkSlug>>
          if (requestId !== requestIdRef.current) return

          if (result.error) {
            const code = result.error.code
            const message = result.error.message?.trim()
            const taken =
              (code && SLUG_TAKEN_CODES.has(code)) ||
              message === "Organization slug already taken" ||
              message === "Organization already exists"
            if (taken) {
              setApiStatus("taken")
              hadAvailabilityErrorRef.current = true
              setError(
                "slug",
                {
                  type: "slugAvailability",
                  message: t("organizationSlugAlreadyTaken"),
                },
                { shouldFocus: false }
              )
              return
            }
            setApiStatus("error")
            return
          }

          setApiStatus("available")
          clearSlugAvailabilityError()
        } catch {
          if (requestId !== requestIdRef.current) return
          setApiStatus("error")
        }
      })()
    }, 400)

    return () => {
      window.clearTimeout(timer)
      requestIdRef.current += 1
    }
  }, [passesClientRules, setError, t, trimmedSlug, clearSlugAvailabilityError])

  return (
    <>
      <FormKit.Field
        control={control}
        name="slug"
        render={({ field, fieldState }) => (
          <slugPlugin.Component
            {...FormKit.bindField({ field, fieldState }, pending)}
            label={t("organizationSlug")}
            description={t("organizationSlugFieldDescription")}
            required
            normalizeOnBlur={false}
          />
        )}
      />
      {asyncStatus !== "idle" ? (
        <p role="status" className="text-xs text-muted-foreground">
          {asyncStatusLabels[asyncStatus]}
        </p>
      ) : null}
      {apiStatus === "error" ? (
        <p className="text-sm text-destructive" role="status">
          {t("organizationSlugCheckFailed")}
        </p>
      ) : null}
    </>
  )
}
