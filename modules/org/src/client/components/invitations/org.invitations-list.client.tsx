"use client"

import { cn } from "@packages/ui"
import { Button } from "@packages/ui/components/button"
import { ScrollArea } from "@packages/ui/components/scroll-area"
import { useTranslations } from "next-intl"
import { InvitationCard } from "./org.invitations-card.client"
import { useInvitations } from "./org.invitations-context.client"
import { InvitationLoadMore } from "./org.invitations-pagination.client"

export function InvitationList() {
  const t = useTranslations("ui")
  const { loading, invitations, fillAvailableSpace, paginated, pages } =
    useInvitations()
  return (
    <>
      {!loading && invitations.length > 0 ? (
        <ScrollArea
          scrollFade
          className={cn("pr-2", fillAvailableSpace ? "h-full" : "max-h-96")}
        >
          <div className="pr-2">
            {invitations.map((invitation) => (
              <InvitationCard key={invitation.id} invitation={invitation} />
            ))}
            {paginated ? (
              <InvitationLoadMore
                active={
                  Boolean(pages.hasNextPage) && !pages.isFetchNextPageError
                }
                loading={pages.isFetchingNextPage}
                load={() => {
                  void pages.fetchNextPage()
                }}
              />
            ) : null}
            {paginated && pages.isFetchNextPageError ? (
              <Button
                variant="ghost"
                onClick={() => void pages.fetchNextPage()}
              >
                {t("invitationsRefresh")}
              </Button>
            ) : null}
            {paginated &&
            !pages.hasNextPage &&
            !pages.isFetchingNextPage &&
            !pages.isFetchNextPageError ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {t("invitationsEndOfList")}
              </p>
            ) : null}
          </div>
        </ScrollArea>
      ) : null}
    </>
  )
}
