"use client"
import { buildLocaleAppUrl } from "@features/i18n/locale-path"
import { authClient } from "@packages/better-auth/client"
import { clientEnv } from "@packages/t3-env/client"
import { Button } from "@packages/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@packages/ui/components/empty"
import { MailOpen } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useOrgAppPaths } from "../org.app-paths.client"
import { useInvitations } from "./org.invitations-context.client"
export function InvitationEmpty() {
  const t = useTranslations("ui")
  const locale = useLocale()
  const paths = useOrgAppPaths()
  const {
    loading,
    error,
    pages,
    invitations,
    typeFilter,
    returnToCurrentPage,
  } = useInvitations()
  return (
    <>
      {!loading && !error && !pages.isError && invitations.length === 0 ? (
        <Empty className="gap-4 px-4 py-10 md:py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MailOpen aria-hidden />
            </EmptyMedia>
            <EmptyTitle className="text-base font-semibold">
              {typeFilter
                ? t("invitationsFilterEmpty")
                : t("noReceivedInvitations")}
            </EmptyTitle>
            <EmptyDescription>
              {t("receivedInvitationsDescription")}
            </EmptyDescription>
          </EmptyHeader>
          {!typeFilter ? (
            <EmptyContent>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const base = clientEnv.NEXT_PUBLIC_AUTH_APP_URL.replace(
                    /\/$/,
                    ""
                  )
                  void authClient.signOut({
                    fetchOptions: {
                      onSuccess: () => {
                        window.location.assign(
                          `${buildLocaleAppUrl(base, locale, "/sign-in")}?returnTo=${encodeURIComponent(returnToCurrentPage ? window.location.href : new URL(paths.organizationsInvitationsUrl, window.location.origin).toString())}`
                        )
                      },
                    },
                  })
                }}
              >
                {t("receivedInvitationsSwitchAccount")}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : null}
    </>
  )
}
