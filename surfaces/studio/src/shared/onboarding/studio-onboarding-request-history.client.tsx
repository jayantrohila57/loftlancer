"use client"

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
import {
  FrameDescription,
  FrameHeader,
  FrameTitle,
} from "@packages/ui/components/frame"
import { ScrollArea } from "@packages/ui/components/scroll-area"
import { Building2, Inbox, RefreshCw } from "lucide-react"
import { useTranslations } from "next-intl"
import { InvitationLoadMore } from "./studio-onboarding-search-pagination.client"

type OrgType = "freelancer" | "studio" | "agency" | "company"
type RequestStatus = "pending" | "invited" | "declined" | "joined"

export function StudioOnboardingRequestHistory({
  requests,
  onWithdraw,
  withdrawing,
  counts,
  selectedType,
  onSelectType,
  hasNext,
  loadingMore,
  loadMore,
  loadError,
  onRefresh,
  refreshing,
}: {
  readonly loading: boolean
  readonly requests: readonly {
    id: string
    organizationName: string
    organizationSlug: string
    description: string | null
    type: OrgType | null
    status: RequestStatus
    createdLabel: string
  }[]
  readonly onWithdraw: (id: string) => void
  readonly withdrawing: string | null
  readonly counts: Record<OrgType | "all", number>
  readonly selectedType: OrgType | ""
  readonly onSelectType: (type: OrgType | "") => void
  readonly hasNext: boolean
  readonly loadingMore: boolean
  readonly loadMore: () => void
  readonly loadError: boolean
  readonly onRefresh: () => void
  readonly refreshing: boolean
}) {
  const t = useTranslations("ui")
  const typeLabel = (type: OrgType) =>
    type === "freelancer"
      ? t("organizationTypeFreelancer")
      : type === "studio"
        ? t("organizationTypeStudio")
        : type === "agency"
          ? t("organizationTypeAgency")
          : t("organizationTypeCompany")
  const statusLabel = (status: RequestStatus) =>
    status === "pending"
      ? t("onboardingRequestStatusPending")
      : status === "invited"
        ? t("onboardingRequestStatusInvited")
        : status === "declined"
          ? t("onboardingRequestStatusDeclined")
          : t("onboardingRequestStatusJoined")
  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <FrameHeader className="relative z-10 flex-row items-start justify-between gap-4">
        <div className="min-w-0">
          <FrameTitle className="text-base">
            {t("onboardingRequestAccessHistory")}
          </FrameTitle>
          <FrameDescription>
            {t("onboardingRequestHistoryDescription")}
          </FrameDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={refreshing}
          onClick={onRefresh}
        >
          <RefreshCw aria-hidden />
          {t("invitationsRefresh")}
        </Button>
      </FrameHeader>
      <fieldset
        className="relative z-10 flex flex-wrap gap-2 pb-3"
        aria-label={t("organizationType")}
      >
        {(["", "freelancer", "studio", "agency", "company"] as const).map(
          (type) => (
            <Badge
              key={type}
              size="lg"
              className="h-8 rounded-md px-2.5 text-sm"
              variant={selectedType === type ? "default" : "outline"}
              render={
                <button
                  type="button"
                  aria-pressed={selectedType === type}
                  onClick={() => onSelectType(type)}
                />
              }
            >
              {type ? typeLabel(type) : t("invitationsFilterAll")}
              <Badge className="ms-1 rounded-full" variant="default">
                {counts[type || "all"]}
              </Badge>
            </Badge>
          )
        )}
      </fieldset>
      <ScrollArea scrollFade className="min-h-0 flex-1">
        <div className="">
          {requests.map((request) => (
            <Alert
              key={request.id}
              role="group"
              className="flex flex-wrap items-center gap-3 py-3 sm:flex-nowrap"
            >
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Building2 aria-hidden className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <AlertTitle>{request.organizationName}</AlertTitle>
                {request.description ? (
                  <AlertDescription className="mt-1 text-sm">
                    {request.description}
                  </AlertDescription>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {request.type ? (
                    <Badge variant="secondary">{typeLabel(request.type)}</Badge>
                  ) : null}
                  <Badge variant="secondary">
                    {statusLabel(request.status)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {t("onboardingRequestAccessRequestedOn", {
                      date: request.createdLabel,
                    })}
                  </span>
                </div>
              </div>
              <AlertAction className="ms-auto mt-0 shrink-0">
                {request.status === "pending" ? (
                  <Button
                    variant="outline"
                    loading={withdrawing === request.id}
                    disabled={withdrawing !== null}
                    onClick={() => onWithdraw(request.id)}
                  >
                    {t("onboardingRequestWithdraw")}
                  </Button>
                ) : null}
              </AlertAction>
            </Alert>
          ))}
          <InvitationLoadMore
            active={hasNext && !loadError}
            loading={loadingMore}
            load={loadMore}
          />
          {loadError ? (
            <Button variant="ghost" onClick={loadMore}>
              {t("invitationsRefresh")}
            </Button>
          ) : null}
          {!hasNext && !loadingMore && requests.length > 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              {t("invitationsEndOfList")}
            </p>
          ) : null}
          {requests.length === 0 && !loadingMore ? (
            <Empty className="min-h-48 py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Inbox aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  {t(
                    selectedType
                      ? "onboardingRequestHistoryFilteredEmpty"
                      : "onboardingRequestAccessHistoryEmptyTitle"
                  )}
                </EmptyTitle>
                {!selectedType ? (
                  <EmptyDescription>
                    {t("onboardingRequestAccessHistoryEmpty")}
                  </EmptyDescription>
                ) : null}
              </EmptyHeader>
            </Empty>
          ) : null}
        </div>
      </ScrollArea>
    </section>
  )
}
