import "server-only"
import { defaultSupportedLocales } from "@features/i18n/constants"
import { I18nProvider } from "@features/i18n/provider"
import type { AccountSectionKey } from "@modules/shell"
import {
  Activity,
  Bell,
  CircleHelp,
  Database,
  Languages,
  LayoutGrid,
  Palette,
  Shield,
  User,
} from "lucide-react"
import { notFound } from "next/navigation"
import { createTranslator, hasLocale } from "next-intl"
import type { ReactNode } from "react"
import { requireAccountSession } from "../../../../auth/src/shared/auth/auth.session"
import { AuthAccountFormatProvider } from "../../../../auth/src/shared/i18n/auth.account-format-provider.client"
import { getAuthCachedMessages } from "../../../../auth/src/shared/i18n/auth.i18n.cache"
import { AuthAccountSectionLayout } from "../../../../auth/src/shared/shell/auth-account-section-layout"
import { StudioPersonalSettingsDialog } from "./studio-personal-settings-dialog.client"

const pages: Readonly<Record<string, () => Promise<ReactNode>>> = {
  "": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/(home)/page"
    )
    return <Page />
  },
  "appearance/density": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/appearance/density/page"
    )
    return <Page />
  },
  appearance: async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/appearance/page"
    )
    return <Page />
  },
  "appearance/sidebar": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/appearance/sidebar/page"
    )
    return <Page />
  },
  "appearance/theme": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/appearance/theme/page"
    )
    return <Page />
  },
  "appearance/zoom": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/appearance/zoom/page"
    )
    return <Page />
  },
  "help-support": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/help-support/page"
    )
    return <Page />
  },
  "help-support/support-tickets": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/help-support/support-tickets/page"
    )
    return <Page />
  },
  "language-region/currency": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/currency/page"
    )
    return <Page />
  },
  "language-region/date-time": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/date-time/page"
    )
    return <Page />
  },
  "language-region/language": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/language/page"
    )
    return <Page />
  },
  "language-region/measurements": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/measurements/page"
    )
    return <Page />
  },
  "language-region/numbers": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/numbers/page"
    )
    return <Page />
  },
  "language-region": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/page"
    )
    return <Page />
  },
  "language-region/region": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/language-region/region/page"
    )
    return <Page />
  },
  notifications: async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/notifications/page"
    )
    return <Page />
  },
  "privacy-data/account-deletion": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/privacy-data/account-deletion/page"
    )
    return <Page />
  },
  "privacy-data/consents": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/privacy-data/consents/page"
    )
    return <Page />
  },
  "privacy-data/data-export": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/privacy-data/data-export/page"
    )
    return <Page />
  },
  "privacy-data/legal-acceptance": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/privacy-data/legal-acceptance/page"
    )
    return <Page />
  },
  "privacy-data": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/privacy-data/page"
    )
    return <Page />
  },
  profile: async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/profile/page"
    )
    return <Page />
  },
  "security/connected-accounts": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(access)/connected-accounts/page"
    )
    return <Page />
  },
  "security/device-authorization": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(access)/device-authorization/page"
    )
    return <Page />
  },
  security: async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(access)/page"
    )
    return <Page />
  },
  "security/permissions": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(access)/permissions/page"
    )
    return <Page />
  },
  "security/sessions": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(access)/sessions/page"
    )
    return <Page />
  },
  "security/activity": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(activity)/activity/page"
    )
    return <Page />
  },
  "security/user-activity/data-management": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(activity)/user-activity/data-management/page"
    )
    return <Page />
  },
  "security/user-activity": async () => {
    const { default: Page } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/security/(activity)/user-activity/page"
    )
    return <Page />
  },
}
const sectionInfo = {
  home: {
    title: "account",
    description: "browseAccountAreasAndOpenAPage",
    icon: LayoutGrid,
  },
  profile: {
    title: "profile",
    description: "manageYourPersonalInformationAndHowYourAccountIsRepresented",
    icon: User,
  },
  security: {
    title: "security",
    description: "manageYourSessionsAndConnectedSignInAccounts",
    icon: Shield,
  },
  activity: {
    title: "activity",
    description: "activityCategorySummary",
    icon: Activity,
  },
  appearance: {
    title: "appearance",
    description: "appearanceCategorySummary",
    icon: Palette,
  },
  languageRegion: {
    title: "languageRegion",
    description: "languageRegionCategorySummary",
    icon: Languages,
  },
  privacyData: {
    title: "privacyAndData",
    description: "managePrivacyConsentsExportAndAccountDeletion",
    icon: Database,
  },
  notifications: {
    title: "notifications",
    description: "notificationsOverviewDescription",
    icon: Bell,
  },
  helpSupport: {
    title: "helpAndSupport",
    description: "helpSupportOverviewDescription",
    icon: CircleHelp,
  },
} as const
function sectionFor(path: string): keyof typeof sectionInfo {
  if (
    path.startsWith("security/activity") ||
    path.startsWith("security/user-activity")
  )
    return "activity"
  if (path.startsWith("security")) return "security"
  if (path.startsWith("language-region")) return "languageRegion"
  if (path.startsWith("privacy-data")) return "privacyData"
  if (path.startsWith("help-support")) return "helpSupport"
  if (path.startsWith("appearance")) return "appearance"
  if (path.startsWith("profile")) return "profile"
  if (path.startsWith("notifications")) return "notifications"
  return "home"
}
export async function StudioPersonalSettingsPage({
  lang,
  section,
  intercepted = false,
}: {
  readonly lang: string
  readonly section?: readonly string[]
  readonly intercepted?: boolean
}) {
  // Never derive account identity from URL: the existing authenticated session gate owns access.
  if (!hasLocale(defaultSupportedLocales, lang)) notFound()
  const params = Promise.resolve({ lang })
  await requireAccountSession(params)
  const key = (section ?? []).join("/")
  const messages = await getAuthCachedMessages(lang)
  const t = createTranslator({ locale: lang, messages, namespace: "ui" }) as (
    key: string
  ) => string
  let content: ReactNode
  if (
    section?.length === 3 &&
    section[0] === "help-support" &&
    section[1] === "support-tickets"
  ) {
    const { default: Ticket } = await import(
      "../../../../auth/src/app/[lang]/(account)/account/help-support/support-tickets/[ticketId]/page"
    )
    const ticketId = section[2]
    if (!ticketId) notFound()
    content = <Ticket params={Promise.resolve({ lang, ticketId })} />
  } else {
    const render = pages[key]
    if (!render || !Object.hasOwn(pages, key)) notFound()
    content = await render()
  }
  const group = sectionFor(key)
  const meta = sectionInfo[group]
  return (
    <I18nProvider locale={lang} messages={messages}>
      <AuthAccountFormatProvider>
        <StudioPersonalSettingsDialog intercepted={intercepted}>
          <AuthAccountSectionLayout
            section={group as AccountSectionKey}
            title={t(meta.title)}
            description={t(meta.description)}
            icon={meta.icon}
          >
            {content}
          </AuthAccountSectionLayout>
        </StudioPersonalSettingsDialog>
      </AuthAccountFormatProvider>
    </I18nProvider>
  )
}
