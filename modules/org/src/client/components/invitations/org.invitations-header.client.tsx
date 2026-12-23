"use client"
import { Button } from "@packages/ui/components/button"
import {
  FrameDescription,
  FrameHeader,
  FrameTitle,
} from "@packages/ui/components/frame"
import {
  PreviewCard,
  PreviewCardPopup,
  PreviewCardTrigger,
} from "@packages/ui/components/preview-card"
import { Separator } from "@packages/ui/components/separator"
import { Info, RefreshCw } from "lucide-react"
import { useTranslations } from "next-intl"
import { useInvitations } from "./org.invitations-context.client"
export function InvitationHeader() {
  const t = useTranslations("ui")
  const {
    signedInEmail,
    loading,
    busy,
    sessionPending,
    session,
    refreshInvitations,
  } = useInvitations()
  return (
    <FrameHeader className="relative z-10 flex-row items-start justify-between gap-4">
      <div className="min-w-0">
        <FrameTitle className="text-base">
          {t("organizationInvitations")}
        </FrameTitle>
        <FrameDescription>
          {t("receivedInvitationsDescription")}
        </FrameDescription>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {signedInEmail ? (
          <>
            <PreviewCard>
              <PreviewCardTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={t("receivedInvitationsSignedInAs", {
                      email: signedInEmail,
                    })}
                    className="text-muted-foreground"
                  />
                }
              >
                <Info aria-hidden className="size-4" />
              </PreviewCardTrigger>
              <PreviewCardPopup align="end">
                {t("receivedInvitationsSignedInAs", { email: signedInEmail })}
              </PreviewCardPopup>
            </PreviewCard>
            <Separator orientation="vertical" className="h-5" />
          </>
        ) : null}
        <Button
          disabled={
            loading || busy !== null || sessionPending || !session?.user
          }
          onClick={() => void refreshInvitations()}
          size="sm"
          type="button"
          variant="outline"
        >
          <RefreshCw aria-hidden />
          {t("invitationsRefresh")}
        </Button>
      </div>
    </FrameHeader>
  )
}
