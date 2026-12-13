"use client"
import { Badge } from "@packages/ui/components/badge"
import { Skeleton } from "@packages/ui/components/skeleton"
import { useTranslations } from "next-intl"
import { useInvitations } from "./org.invitations-context.client"
export function InvitationFilters() {
  const t = useTranslations("ui")
  const { paginated, typeFilter, selectType, counts } = useInvitations()
  return (
    <>
      {paginated ? (
        <fieldset
          className="relative z-10 flex flex-wrap gap-2 pb-3"
          aria-label={t("organizationType")}
        >
          {(["", "freelancer", "studio", "agency", "company"] as const).map(
            (type) => (
              <Badge
                key={type}
                size="lg"
                className="h-auto rounded-full py-4 pr-2 pl-2 text-sm"
                render={
                  <button
                    type="button"
                    aria-pressed={typeFilter === type}
                    onClick={() => selectType(type)}
                  />
                }
                variant={typeFilter === type ? "default" : "outline"}
              >
                {type
                  ? t(
                      (
                        {
                          freelancer: "organizationTypeFreelancer",
                          studio: "organizationTypeStudio",
                          agency: "organizationTypeAgency",
                          company: "organizationTypeCompany",
                        } as const
                      )[type]
                    )
                  : t("invitationsFilterAll")}
                {counts ? (
                  <Badge className="ms-1 rounded-full" variant={"default"}>
                    {counts[type || "all"]}
                  </Badge>
                ) : (
                  <Skeleton
                    aria-hidden="true"
                    className="ms-1 h-5 w-6 rounded-full"
                  />
                )}
              </Badge>
            )
          )}
        </fieldset>
      ) : null}
    </>
  )
}
