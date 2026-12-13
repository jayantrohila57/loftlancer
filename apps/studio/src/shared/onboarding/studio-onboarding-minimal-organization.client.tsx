"use client"

import { FormKit } from "@features/form"
import { formatOrgClientError } from "@modules/org"
import { securityRpc } from "@modules/security/client"
import { authClient } from "@packages/better-auth/client"
import { Button } from "@packages/ui/components/button"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { useRouter } from "@/shared/i18n/studio.i18n"
import { syncStudioOnboardingAfterOrganizationCreate } from "./studio-onboarding.actions.server"
import { studioOnboardingOrganizationSchema } from "./studio-onboarding-organization-schema.client"
import {
  StudioOnboardingSlugAutoFill,
  StudioOnboardingSlugField,
  StudioOnboardingSlugPreview,
} from "./studio-onboarding-slug-fields.client"

export function StudioOnboardingMinimalOrganization() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const router = useRouter()
  const [createdId, setCreatedId] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)
  const [pending, setPending] = useState(false)
  const schema = studioOnboardingOrganizationSchema(t).pick({
    name: true,
    slug: true,
    type: true,
    description: true,
  })

  async function submit(values: {
    name: string
    slug: string
    type: "freelancer" | "studio" | "agency" | "company"
    description?: string
  }) {
    setPending(true)
    try {
      await toastManager.promise(
        (async () => {
          let organizationId = createdId
          if (!organizationId) {
            const availability = await authClient.organization.checkSlug({
              slug: values.slug.trim().toLowerCase(),
            })
            if (availability.error) {
              const code = availability.error.code
              throw new Error(
                code === "ORGANIZATION_SLUG_ALREADY_TAKEN" ||
                  code === "ORGANIZATION_ALREADY_EXISTS"
                  ? t("organizationSlugAlreadyTaken")
                  : t("organizationSlugCheckFailed")
              )
            }
            const result = await authClient.organization.create({
              metadata: {
                setup: {
                  version: 3,
                  type: values.type,
                  description: values.description?.trim(),
                },
              },
              name: values.name.trim(),
              slug: values.slug.trim().toLowerCase(),
            })
            if (result.error)
              throw new Error(
                formatOrgClientError(result.error, {
                  fallback: t("couldNotCreateOrganization"),
                  limitMessage: t("organizationCreateLimitReached"),
                  slugTakenMessage: t("organizationSlugAlreadyTaken"),
                })
              )
            organizationId = result.data?.id ?? null
            if (!organizationId) throw new Error(t("operationFailed"))
            setCreatedId(organizationId)
          }
          const active = await authClient.organization.setActive({
            organizationId,
          })
          if (active.error) throw new Error(t("couldNotSwitchOrganization"))
          const provision = await securityRpc.security.org.provisioning.resume()
          if (provision.status !== "success") throw new Error(provision.message)
          await syncStudioOnboardingAfterOrganizationCreate(locale)
          setComplete(true)
          router.refresh()
        })(),
        {
          loading: t("creatingOrganization"),
          success: t("organizationCreated"),
          error: (error: unknown) =>
            error instanceof Error ? error.message : t("operationFailed"),
        }
      )
    } catch {
      // The toast reports the failure; a retry resumes the created organization.
    } finally {
      setPending(false)
    }
  }

  if (complete)
    return (
      <p className="text-sm text-foreground" role="status">
        {t("organizationCreated")}
      </p>
    )

  return (
    <div className="w-full max-w-4xl">
      <FormKit
        schema={schema}
        defaultValues={{
          name: "",
          slug: "",
          type: "freelancer",
          description: "",
        }}
        onSubmit={submit}
        variant="embedded"
      >
        <FormKit.Section
          title={t("onboardingOrganizationBasicsTitle")}
          description={t("onboardingOrganizationBasicsDescription")}
        >
          <div className="flex flex-col gap-4">
            <FormKit.Field
              type="text"
              name="name"
              label={t("organizationName")}
              description={t("organizationNameFieldDescription")}
              required
            />
            <StudioOnboardingSlugField />
            <StudioOnboardingSlugAutoFill />
            <StudioOnboardingSlugPreview />
            <FormKit.Field
              type="select"
              name="type"
              label={t("organizationType")}
              required
              options={[
                { value: "freelancer", label: t("organizationTypeFreelancer") },
                { value: "studio", label: t("organizationTypeStudio") },
                { value: "agency", label: t("organizationTypeAgency") },
                { value: "company", label: t("organizationTypeCompany") },
              ]}
            />
            <FormKit.Field
              type="textarea"
              name="description"
              label={t("organizationDescriptionOptional")}
              maxLength={500}
            />
            <div>
              <Button disabled={pending} type="submit">
                {pending ? t("creatingOrganization") : t("createOrganization")}
              </Button>
            </div>
          </div>
        </FormKit.Section>
      </FormKit>
    </div>
  )
}
