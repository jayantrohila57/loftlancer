"use client"

import { AdvancedTextField } from "@features/field-kit/plugins/advanced-text"
import { securityRpc } from "@modules/security/client"
import { useInfiniteQuery, useQueryClient } from "@packages/react-query"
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
import { toastManager } from "@packages/ui/components/toast"
import { Search } from "lucide-react"
import { useFormatter, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { StudioOnboardingRequestHistory } from "./studio-onboarding-request-history.client"
import { StudioOnboardingRequestResults } from "./studio-onboarding-request-results.client"
import { InvitationLoadMore } from "./studio-onboarding-search-pagination.client"

type OrganizationJoinSearchResponse = Awaited<
  ReturnType<typeof securityRpc.security.org.joinRequests.search>
>
type OrganizationJoinMineResponse = Awaited<
  ReturnType<typeof securityRpc.security.org.joinRequests.mine>
>

function requireData<T>(response: {
  status: string
  message: string
  data?: T | null
}): T {
  if (response.status !== "success" || response.data == null) {
    throw new Error(response.message)
  }
  return response.data
}

export function StudioOnboardingRequestAccess({
  view = "search",
}: {
  readonly view?: "search" | "requests"
}) {
  const t = useTranslations("ui")
  const format = useFormatter()
  const queryClient = useQueryClient()
  const [term, setTerm] = useState("")
  const [deferredTerm, setDeferredTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState<
    "" | "freelancer" | "studio" | "agency" | "company"
  >("")
  useEffect(() => {
    const timer = setTimeout(() => setDeferredTerm(term.trim()), 350)
    return () => clearTimeout(timer)
  }, [term])
  const [pendingOrganizationId, setPendingOrganizationId] = useState<
    string | null
  >(null)
  const [withdrawing, setWithdrawing] = useState<string | null>(null)
  const search = useInfiniteQuery({
    queryKey: [
      "organization-join-requests",
      "search",
      "infinite-v2",
      deferredTerm,
      typeFilter,
    ],
    enabled: deferredTerm.length >= 2,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const response: OrganizationJoinSearchResponse =
        await securityRpc.security.org.joinRequests.search({
          query: {
            term: deferredTerm,
            type: typeFilter || undefined,
            offset: pageParam,
          },
        })
      return requireData(response)
    },
    getNextPageParam: (page) => page.nextOffset ?? undefined,
  })
  const [historyType, setHistoryType] = useState<
    "" | "freelancer" | "studio" | "agency" | "company"
  >("")
  const mine = useInfiniteQuery({
    queryKey: ["organization-join-requests", "mine", "paged-v1", historyType],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const response: OrganizationJoinMineResponse =
        await securityRpc.security.org.joinRequests.mine({
          query: { offset: pageParam, type: historyType || undefined },
        })
      return requireData(response)
    },
    getNextPageParam: (page) => page.nextOffset ?? undefined,
  })

  async function requestAccess(organizationId: string) {
    setPendingOrganizationId(organizationId)
    try {
      await toastManager.promise(
        (async () => {
          const response = await securityRpc.security.org.joinRequests.create({
            payload: { organizationId },
          })
          if (response.status !== "success") {
            throw new Error(response.message)
          }
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: ["organization-join-requests", "search"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["organization-join-requests", "mine"],
            }),
          ])
        })(),
        {
          error: t("onboardingRequestAccessError"),
          loading: t("onboardingRequestAccessSending"),
          success: t("onboardingRequestAccessSent"),
        }
      )
    } catch {
      // The promise toast reports the error.
    } finally {
      setPendingOrganizationId(null)
    }
  }

  const formattedRequests = (
    mine.data?.pages.flatMap((page) => page.requests) ?? []
  ).map((request) => ({
    ...request,
    createdLabel: format.dateTime(request.createdAt, { dateStyle: "medium" }),
  }))

  async function withdrawRequest(requestId: string) {
    setWithdrawing(requestId)
    try {
      await toastManager.promise(
        (async () => {
          const response = await securityRpc.security.org.joinRequests.withdraw(
            { payload: { requestId } }
          )
          if (response.status !== "success") throw new Error(response.message)
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: ["organization-join-requests", "search"],
            }),
            queryClient.invalidateQueries({
              queryKey: ["organization-join-requests", "mine"],
            }),
          ])
        })(),
        {
          loading: t("onboardingRequestWithdrawing"),
          success: t("onboardingRequestWithdrawn"),
          error: t("onboardingRequestWithdrawError"),
        }
      )
    } catch {
      // The promise toast reports the error.
    } finally {
      setWithdrawing(null)
    }
  }

  async function refreshRequests() {
    try {
      await toastManager.promise(mine.refetch({ throwOnError: true }), {
        loading: t("onboardingRequestsRefreshing"),
        success: t("onboardingRequestsRefreshed"),
        error: t("onboardingRequestsRefreshError"),
      })
    } catch {
      // The promise toast reports the error.
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      {view === "search" ? (
        <section className="flex min-h-0 flex-1 flex-col">
          <FrameHeader className="relative z-10 flex-col items-start justify-between gap-4 sm:flex-row">
            <div className="min-w-0">
              <FrameTitle className="text-base">
                {t("onboardingRequestAccessSearchLabel")}
              </FrameTitle>
              <FrameDescription>
                {t("onboardingRequestAccessSearchDescription")}
              </FrameDescription>
            </div>
            <div className="w-full sm:w-80">
              <AdvancedTextField
                label={
                  <span className="sr-only">
                    {t("onboardingRequestAccessSearchLabel")}
                  </span>
                }
                name="term"
                placeholder={t("onboardingRequestAccessSearchPlaceholder")}
                type="search"
                value={term}
                onValueChange={setTerm}
                messages={{ clearSearch: t("clearSearch") }}
              />
            </div>
          </FrameHeader>
          {deferredTerm.length < 2 ? (
            <Empty className="min-h-0 flex-1 py-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search aria-hidden />
                </EmptyMedia>
                <EmptyTitle className="text-base">
                  {t("onboardingRequestAccessSearchLabel")}
                </EmptyTitle>
                <EmptyDescription>
                  {t("onboardingRequestAccessSearchHint")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}
          {search.isPending && deferredTerm.length >= 2 ? (
            <p className="text-sm text-muted-foreground" role="status">
              {t("loading")}
            </p>
          ) : null}
          {search.isError && !search.data ? (
            <div className="flex flex-wrap items-center gap-2" role="alert">
              <p className="text-sm text-destructive">
                {t("onboardingRequestAccessSearchError")}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={search.isFetching}
                onClick={() => void search.refetch()}
              >
                {t("invitationsRefresh")}
              </Button>
            </div>
          ) : null}
          {search.data ? (
            <>
              <fieldset
                className="relative z-10 flex flex-wrap gap-2 pb-3"
                aria-label={t("organizationType")}
              >
                {(
                  ["", "freelancer", "studio", "agency", "company"] as const
                ).map((type) => (
                  <Badge
                    key={type}
                    size="lg"
                    className="h-8 rounded-md px-2.5 text-sm"
                    variant={typeFilter === type ? "default" : "outline"}
                    render={
                      <button
                        type="button"
                        aria-pressed={typeFilter === type}
                        onClick={() => setTypeFilter(type)}
                      />
                    }
                  >
                    {type === "freelancer"
                      ? t("organizationTypeFreelancer")
                      : type === "studio"
                        ? t("organizationTypeStudio")
                        : type === "agency"
                          ? t("organizationTypeAgency")
                          : type === "company"
                            ? t("organizationTypeCompany")
                            : t("invitationsFilterAll")}
                    <Badge className="ms-1 rounded-full" variant="default">
                      {search.data.pages[0]?.counts[type || "all"]}
                    </Badge>
                  </Badge>
                ))}
              </fieldset>
              <ScrollArea scrollFade className="min-h-0 flex-1 pr-2">
                <div className="pr-2">
                  <StudioOnboardingRequestResults
                    organizations={search.data.pages.flatMap(
                      (page) => page.organizations
                    )}
                    onRequest={requestAccess}
                    pendingOrganizationId={pendingOrganizationId}
                  />
                  <InvitationLoadMore
                    active={
                      Boolean(search.hasNextPage) &&
                      !search.isFetchNextPageError
                    }
                    loading={search.isFetchingNextPage}
                    load={() => void search.fetchNextPage()}
                  />
                  {search.isFetchNextPageError ? (
                    <Button
                      variant="ghost"
                      onClick={() => void search.fetchNextPage()}
                    >
                      {t("invitationsRefresh")}
                    </Button>
                  ) : null}
                  {!search.hasNextPage &&
                  search.data.pages[0]?.organizations.length ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      {t("invitationsEndOfList")}
                    </p>
                  ) : null}
                </div>
              </ScrollArea>
            </>
          ) : null}
        </section>
      ) : null}
      {view === "requests" && mine.isPending ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("loading")}
        </p>
      ) : null}
      {view === "requests" && mine.isError && !mine.data ? (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="text-sm text-destructive">
            {t("onboardingRequestsRefreshError")}
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={mine.isFetching}
            onClick={() => void refreshRequests()}
          >
            {t("invitationsRefresh")}
          </Button>
        </div>
      ) : null}
      {view === "requests" && mine.data?.pages[0] ? (
        <StudioOnboardingRequestHistory
          loading={false}
          requests={formattedRequests}
          counts={mine.data.pages[0].counts}
          selectedType={historyType}
          onSelectType={setHistoryType}
          hasNext={Boolean(mine.hasNextPage)}
          loadingMore={mine.isFetchingNextPage}
          loadMore={() => void mine.fetchNextPage()}
          loadError={mine.isFetchNextPageError}
          onWithdraw={(id) => void withdrawRequest(id)}
          withdrawing={withdrawing}
          onRefresh={() => void refreshRequests()}
          refreshing={mine.isRefetching}
        />
      ) : null}
    </div>
  )
}
