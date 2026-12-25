"use client"

import {
  accountHubDestinationDescription,
  accountHubSectionDescription,
  accountSidebarNavGroups,
  ShellAccountDestinationList,
} from "@modules/shell"
import { authClient } from "@packages/better-auth/client"
import { Skeleton } from "@packages/ui/components/skeleton"
import { useTranslations } from "next-intl"
import { AuthSessionEndedNotice } from "../session-ended/auth.session-ended-notice.client"

export function AuthAccountOverviewSummary() {
  const t = useTranslations("ui")

  const { data, isPending, error, refetch } = authClient.useSession()
  if (isPending) {
    return <Skeleton className="h-12 w-48" />
  }
  if (error) {
    return (
      <div>
        {t("unableToLoadYourAccount")}{" "}
        <button type="button" className="underline" onClick={() => refetch()}>
          {t("tryAgain")}
        </button>
      </div>
    )
  }
  if (!data?.user) {
    return <AuthSessionEndedNotice />
  }
  return (
    <dl className="space-y-2">
      <div>
        <dt className="font-medium text-foreground">{t("name")}</dt>
        <dd>{data.user.name}</dd>
      </div>
      <div>
        <dt className="font-medium text-foreground">{t("email")}</dt>
        <dd>{data.user.email}</dd>
      </div>
    </dl>
  )
}

export function AuthAccountOverviewManage() {
  const t = useTranslations("ui")

  const groups = accountSidebarNavGroups(t)
  return (
    <div className="divide-y">
      {groups.map((group) => (
        <section
          key={group.label}
          aria-label={group.label}
          className="py-3 first:pt-0 last:pb-0"
        >
          <h3 className="mb-2 text-xs font-semibold text-muted-foreground">
            {group.label}
          </h3>
          <ShellAccountDestinationList
            items={group.items
              .filter((item) => item.href !== "/account")
              .map((item) => ({
                ...item,
                description: item.subItems?.length
                  ? accountHubSectionDescription(t, item.href)
                  : accountHubDestinationDescription(t, item.href),
              }))}
          />
        </section>
      ))}
    </div>
  )
}
