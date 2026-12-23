"use client"

import type { securityRpc } from "@modules/security/client"
import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@packages/ui/components/alert"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@packages/ui/components/empty"
import { Building2, SearchX } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link } from "@/shared/i18n/studio.i18n"

type Organization =
  Awaited<
    ReturnType<typeof securityRpc.security.org.joinRequests.search>
  > extends { data: infer Data }
    ? NonNullable<Data> extends { organizations: infer Organizations }
      ? Organizations extends readonly (infer Item)[]
        ? Item
        : never
      : never
    : never

function organizationTypeLabel(
  type: NonNullable<Organization["type"]>,
  t: ReturnType<typeof useTranslations<"ui">>
) {
  switch (type) {
    case "freelancer":
      return t("organizationTypeFreelancer")
    case "studio":
      return t("organizationTypeStudio")
    case "agency":
      return t("organizationTypeAgency")
    case "company":
      return t("organizationTypeCompany")
  }
}

export function StudioOnboardingRequestResults({
  organizations,
  onRequest,
  pendingOrganizationId,
}: {
  readonly organizations: readonly Organization[]
  readonly onRequest: (organizationId: string) => void | Promise<void>
  readonly pendingOrganizationId: string | null
}) {
  const t = useTranslations("ui")

  if (organizations.length === 0) {
    return (
      <Empty className="min-h-48 py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchX aria-hidden />
          </EmptyMedia>
          <EmptyTitle className="text-base">
            {t("onboardingRequestAccessNoResultsTitle")}
          </EmptyTitle>
          <EmptyDescription>
            {t("onboardingRequestAccessNoResults")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <ul className="space-y-3 pt-2">
      {organizations.map((organization) => {
        const status = organization.requestStatus
        const disabled =
          pendingOrganizationId !== null ||
          status === "pending" ||
          status === "invited"
        const label =
          status === "pending"
            ? t("onboardingRequestAccessPending")
            : status === "invited"
              ? t("onboardingRequestAccessInvitationSent")
              : status === "declined"
                ? t("onboardingRequestAccessAgain")
                : t("onboardingRequestAccessButton")

        return (
          <li key={organization.id}>
            <Alert
              role="group"
              className="my-2 flex flex-wrap items-center gap-3 sm:flex-nowrap"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Building2 aria-hidden className="size-6" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTitle>{organization.name}</AlertTitle>
                  {organization.type ? (
                    <Badge variant="secondary">
                      {organizationTypeLabel(organization.type, t)}
                    </Badge>
                  ) : null}
                  {status ? (
                    <Badge
                      variant={status === "declined" ? "outline" : "secondary"}
                    >
                      {status === "pending"
                        ? t("onboardingRequestAccessPending")
                        : status === "invited"
                          ? t("onboardingRequestAccessInvitationSent")
                          : t("onboardingRequestAccessDeclined")}
                    </Badge>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("onboardingRequestAccessSlug", {
                    slug: organization.slug,
                  })}
                </p>
                {organization.description ? (
                  <AlertDescription className="mt-1 text-sm">
                    {organization.description}
                  </AlertDescription>
                ) : null}
              </div>
              <AlertAction className="ms-auto mt-0 shrink-0">
                {organization.hasInvitation ? (
                  <Button
                    render={<Link href="/onboarding/join" />}
                    variant="outline"
                  >
                    {t("onboardingViewInvitation")}
                  </Button>
                ) : (
                  <Button
                    disabled={disabled}
                    loading={pendingOrganizationId === organization.id}
                    onClick={() => void onRequest(organization.id)}
                    size="sm"
                    variant={status === "declined" ? "outline" : "default"}
                  >
                    {label}
                  </Button>
                )}
              </AlertAction>
            </Alert>
          </li>
        )
      })}
    </ul>
  )
}
