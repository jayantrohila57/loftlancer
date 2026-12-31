"use client"
import { Button } from "@packages/ui/components/button"
import { Frame, FramePanel } from "@packages/ui/components/frame"
import Shell from "@packages/ui/components/shell"
import { Spinner } from "@packages/ui/components/spinner"
import { useTranslations } from "next-intl"
import { useOrgAppPaths } from "../org.app-paths.client"
import { OrgInvitationVerifyEmailPrompt } from "./org.invitation-verify-email-prompt.client"
import { InvitationAcceptDialog } from "./org.invitations-accept.client"
import type { InvitationOptions } from "./org.invitations-context.client"
import {
  InvitationProvider,
  useInvitations,
} from "./org.invitations-context.client"
import { InvitationDeclineDialog } from "./org.invitations-decline.client"
import { InvitationEmpty } from "./org.invitations-empty.client"
import { InvitationFilters } from "./org.invitations-filters.client"
import { InvitationHeader } from "./org.invitations-header.client"
import { InvitationList } from "./org.invitations-list.client"

function InvitationContent({
  continuous = false,
}: {
  readonly continuous?: boolean
}) {
  const t = useTranslations("ui")
  const paths = useOrgAppPaths()
  const {
    fillAvailableSpace,
    error,
    invitations,
    loading,
    paginated,
    pages,
    joinedNeedsRecovery,
    retryJoinedOrganization,
    busy,
    verifyRequired,
  } = useInvitations()
  return (
    <Shell.Section
      className={fillAvailableSpace ? "min-h-0 flex-1" : undefined}
      variant="dashboard"
    >
      <Frame className={fillAvailableSpace ? "min-h-0 flex-1" : undefined}>
        <InvitationHeader />
        <InvitationFilters />
        <FramePanel
          className={
            continuous
              ? "flex min-h-0 flex-1 flex-col border-0 bg-transparent p-0 before:hidden"
              : `border-0 bg-transparent p-0 before:hidden ${!error && (invitations.length === 0 || (fillAvailableSpace && loading)) && fillAvailableSpace ? "absolute inset-0 flex items-center" : ""} ${fillAvailableSpace && !loading && invitations.length > 0 ? "min-h-0 flex-1" : ""}`
          }
        >
          {loading ? (
            <div
              className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-sm text-muted-foreground"
              role="status"
            >
              <Spinner aria-hidden />
              <span>{t("loading")}</span>
            </div>
          ) : null}
          {verifyRequired ? <OrgInvitationVerifyEmailPrompt /> : null}
          {error || (paginated && pages.isError && !pages.data) ? (
            <div role="alert" className="space-y-2 text-sm text-destructive">
              <p>{error || t("invitationsLoadError")}</p>
              {joinedNeedsRecovery ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    disabled={busy !== null}
                    onClick={() => void retryJoinedOrganization()}
                  >
                    {t("tryAgain")}
                  </Button>
                  <Button
                    variant="outline"
                    render={<a href={paths.organizationsListUrl} />}
                  >
                    {t("organizations")}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
          <InvitationEmpty />
          <InvitationList />
        </FramePanel>
      </Frame>
      <InvitationAcceptDialog />
      <InvitationDeclineDialog />
    </Shell.Section>
  )
}
export function OrgInvitationsScreen({
  continuous = false,
  ...options
}: InvitationOptions & { readonly continuous?: boolean } = {}) {
  return (
    <InvitationProvider {...options}>
      <InvitationContent continuous={continuous} />
    </InvitationProvider>
  )
}
