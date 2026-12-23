"use client"

import { Badge } from "@packages/ui/components/badge"
import { Building2, Check } from "lucide-react"
import { useTranslations } from "next-intl"

export function StudioOnboardingOrganizationCreated({
  organization,
}: {
  readonly organization: {
    readonly name: string
    readonly slug: string
    readonly type: "freelancer" | "studio" | "agency" | "company" | null
    readonly description: string | null
  }
}) {
  const t = useTranslations("ui")
  const typeLabels = {
    freelancer: t("organizationTypeFreelancer"),
    studio: t("organizationTypeStudio"),
    agency: t("organizationTypeAgency"),
    company: t("organizationTypeCompany"),
  }

  return (
    <section
      className="w-full max-w-2xl space-y-6"
      aria-labelledby="created-organization-title"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Check aria-hidden className="size-5" />
        </span>
        <div className="space-y-1">
          <h2 id="created-organization-title" className="text-lg font-semibold">
            {t("organizationCreated")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("onboardingOrganizationCreatedDescription")}
          </p>
        </div>
      </div>
      <div className="rounded-lg border border-border p-5">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Building2 aria-hidden className="size-5" />
          </span>
          <div className="min-w-0 space-y-2">
            <h3 className="font-semibold">{organization.name}</h3>
            {organization.description ? (
              <p className="text-sm text-muted-foreground">
                {organization.description}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {organization.type ? (
                <Badge variant="secondary">
                  {typeLabels[organization.type]}
                </Badge>
              ) : null}
              <span>
                {t("organizationSlugPreview", { slug: organization.slug })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
