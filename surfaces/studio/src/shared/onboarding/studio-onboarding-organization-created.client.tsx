"use client"

import { FormKit } from "@features/form-kit"
import { securityRpc } from "@modules/security/client"
import { authClient } from "@packages/better-auth/client"
import { toastManager } from "@packages/ui/components/toast"
import { Building2, Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"
import { useRouter } from "@/shared/i18n/studio.i18n"
import { syncStudioOnboardingAfterOrganizationCreate } from "./studio-onboarding.actions.server"
import { useStudioOnboardingPlanSelection } from "./studio-onboarding-plan-selection.client"

export function StudioOnboardingOrganizationCreated({
  organization,
}: {
  readonly organization: {
    readonly id: string
    readonly name: string
    readonly slug: string
    readonly type: "freelancer" | "studio" | "agency" | "company" | null
    readonly description: string | null
  }
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const router = useRouter()
  const { pending, setPending } = useStudioOnboardingPlanSelection()
  const typeLabels = {
    freelancer: t("organizationTypeFreelancer"),
    studio: t("organizationTypeStudio"),
    agency: t("organizationTypeAgency"),
    company: t("organizationTypeCompany"),
  }
  async function continueToPlan() {
    if (pending) return
    setPending(true)
    try {
      const active = await authClient.organization.setActive({
        organizationId: organization.id,
      })
      if (active.error) throw new Error(t("couldNotSwitchOrganization"))
      const provision = await securityRpc.security.org.provisioning.resume()
      if (provision.status !== "success") throw new Error(t("operationFailed"))
      await syncStudioOnboardingAfterOrganizationCreate(locale)
      router.replace("/onboarding/plan")
    } catch {
      toastManager.add({ title: t("operationFailed"), type: "error" })
    } finally {
      setPending(false)
    }
  }
  return (
    <FormKit
      id="studio-onboarding-organization-form"
      schema={z.object({})}
      defaultValues={{}}
      onSubmit={continueToPlan}
      isPending={pending}
      className="w-full max-w-2xl"
    >
      {() => (
        <section
          className="space-y-4"
          aria-labelledby="created-organization-title"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <Building2 aria-hidden className="size-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <h2
                id="created-organization-title"
                className="text-xl font-semibold break-words"
              >
                {organization.name}
              </h2>
              <p className="flex flex-wrap gap-2 text-sm break-all text-muted-foreground">
                <span>{organization.slug}</span>
                {organization.type ? (
                  <>
                    <span aria-hidden>{"·"}</span>
                    <span>{typeLabels[organization.type]}</span>
                  </>
                ) : null}
              </p>
              {organization.description ? (
                <p className="text-sm break-words text-muted-foreground">
                  {organization.description}
                </p>
              ) : null}
            </div>
          </div>
          <p
            className="flex items-center gap-1.5 text-sm text-muted-foreground"
            role="status"
          >
            <Check aria-hidden className="size-4 text-primary" />
            {t("organizationCreated")}
            {" · "}
            {t("onboardingOrganizationCreatedDescription")}
          </p>
        </section>
      )}
    </FormKit>
  )
}
