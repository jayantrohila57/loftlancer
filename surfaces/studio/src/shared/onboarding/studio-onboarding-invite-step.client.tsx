"use client"

import {
  OrgOrganizationInvitationsScreen,
  STUDIO_ONBOARDING_INVITE_FORM_ID,
} from "@modules/org"
import { Spinner } from "@packages/ui/components/spinner"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { createContext, useContext } from "react"
import { completeStudioOnboardingInviteForClient } from "@/shared/onboarding/studio-onboarding.actions.server"
import { studioAbsolutePath } from "@/shared/org/studio-org.paths"
import { StudioOnboardingJoinTabs } from "./studio-onboarding-join-tabs.client"

type InviteOrganization = { readonly id: string; readonly role: string }
const InviteOrganizationContext = createContext<InviteOrganization | null>(null)

/** The invite layout has already authorized the exact organization server-side. */
export function StudioOnboardingInviteOrganizationProvider({
  organization,
  children,
}: {
  readonly organization: InviteOrganization
  readonly children: ReactNode
}) {
  return (
    <InviteOrganizationContext.Provider value={organization}>
      {children}
    </InviteOrganizationContext.Provider>
  )
}

export function StudioOnboardingInviteStep({
  view = "invite",
}: {
  readonly view?: "invite" | "pending"
}) {
  const locale = useLocale()
  const t = useTranslations("ui")
  const organization = useContext(InviteOrganizationContext)
  if (!organization) {
    return (
      <div
        className="flex min-h-24 items-center justify-center gap-2 text-sm text-muted-foreground"
        role="status"
      >
        <Spinner aria-hidden />
        {t("loading")}
      </div>
    )
  }
  return (
    <OrgOrganizationInvitationsScreen
      organizationId={organization.id}
      organizationRole={organization.role}
      formId={STUDIO_ONBOARDING_INVITE_FORM_ID}
      view={view}
      onInviteSent={async () => {
        const { slug } = await completeStudioOnboardingInviteForClient(locale)
        window.location.assign(studioAbsolutePath(locale, `/${slug}`))
      }}
    />
  )
}

export function StudioOnboardingInviteTabs() {
  return <StudioOnboardingJoinTabs inviteJourney />
}
