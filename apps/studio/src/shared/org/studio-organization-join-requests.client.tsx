"use client"

import { useQuery, useQueryClient } from "@packages/react-query"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@packages/ui/components/avatar"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@packages/ui/components/frame"
import { toastManager } from "@packages/ui/components/toast"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import {
  listStudioJoinRequests,
  respondStudioJoinRequest,
} from "./studio-org-management.actions.server"

export function StudioOrganizationJoinRequests({
  organizationId,
  organizationSlug,
}: {
  readonly organizationId: string
  readonly organizationSlug: string
}) {
  const lang = useLocale()
  const t = useTranslations("ui")
  const format = useFormatter()
  const queryClient = useQueryClient()
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null)
  const requests = useQuery({
    queryKey: ["organization-join-requests", "inbox", organizationId],
    queryFn: async () => {
      const response = await listStudioJoinRequests({
        lang,
        slug: organizationSlug,
        organizationId,
      })
      if (response.status !== "success") throw new Error(response.message)
      return response.data.requests
    },
  })

  async function respond(requestId: string, decision: "approve" | "decline") {
    setBusyRequestId(requestId)
    try {
      await toastManager.promise(
        (async () => {
          const response = await respondStudioJoinRequest({
            lang,
            slug: organizationSlug,
            organizationId,
            requestId,
            decision,
          })
          if (response.status !== "success") throw new Error(response.message)
          await queryClient.invalidateQueries({
            queryKey: ["organization-join-requests", "inbox", organizationId],
          })
          return response.data.status
        })(),
        {
          error: t("organizationJoinRequestActionError"),
          loading: t(
            decision === "approve"
              ? "organizationJoinRequestApproving"
              : "organizationJoinRequestDeclining"
          ),
          success: t(
            decision === "approve"
              ? "organizationJoinRequestApproved"
              : "organizationJoinRequestDeclined"
          ),
        }
      )
    } catch {
      // The promise toast reports the error.
    } finally {
      setBusyRequestId(null)
    }
  }

  const dateFormatter = (date: Date | string) =>
    format.dateTime(typeof date === "string" ? new Date(date) : date, {
      dateStyle: "medium",
    })

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>{t("organizationJoinRequestsTitle")}</FrameTitle>
        <FrameDescription>
          {t("organizationJoinRequestsDescription")}
        </FrameDescription>
      </FrameHeader>
      <FramePanel>
        {requests.isPending ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : null}
        {requests.isError ? (
          <p className="text-sm text-destructive" role="alert">
            {t("organizationJoinRequestLoadError")}
          </p>
        ) : null}
        {!requests.isPending &&
        !requests.isError &&
        requests.data?.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("organizationJoinRequestsEmpty")}
          </p>
        ) : null}
        {requests.data?.map((request) => (
          <div
            className="flex flex-wrap items-start gap-3 border-b py-3 last:border-b-0"
            key={request.id}
          >
            <Avatar aria-hidden="true" className="size-9">
              {request.image ? (
                <AvatarImage alt="" src={request.image} />
              ) : null}
              <AvatarFallback>{request.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium">{request.name}</p>
              <p className="text-sm text-muted-foreground">{request.email}</p>
              {request.message ? (
                <p className="text-sm text-muted-foreground">
                  {request.message}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {t("organizationJoinRequestDate", {
                  date: dateFormatter(request.createdAt),
                })}
              </p>
            </div>
            <Badge variant="secondary">
              {t("organizationJoinRequestPending")}
            </Badge>
            <div className="flex gap-2">
              <Button
                disabled={busyRequestId !== null}
                loading={busyRequestId === request.id}
                onClick={() => void respond(request.id, "approve")}
                size="sm"
              >
                {t("organizationJoinRequestApprove")}
              </Button>
              <Button
                disabled={busyRequestId !== null}
                onClick={() => void respond(request.id, "decline")}
                size="sm"
                variant="outline"
              >
                {t("organizationJoinRequestDecline")}
              </Button>
            </div>
          </div>
        ))}
      </FramePanel>
    </Frame>
  )
}
