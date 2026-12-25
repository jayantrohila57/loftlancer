import type {
  ShellBreadcrumbItem,
  ShellSidebarNavSubItem,
} from "@features/shell"
import type { LucideIcon } from "lucide-react"
import {
  Activity,
  Banknote,
  Bell,
  CalendarClock,
  CircleHelp,
  Database,
  Download,
  FileText,
  Globe,
  Languages,
  LayoutDashboard,
  Link2,
  Monitor,
  MousePointer2,
  Palette,
  Percent,
  Ruler,
  Settings2,
  Shield,
  Terminal,
  User,
  UserRoundX,
  ZoomIn,
} from "lucide-react"
import { accountSectionTabs } from "./shell.account-section-tabs.client"
import type { ShellTranslate } from "./shell.messages"

const tabIcons: Readonly<Record<string, LucideIcon>> = {
  overview: LayoutDashboard,
  account: User,
  security: Shield,
  resource: Database,
  sessions: Monitor,
  "connected-accounts": Link2,
  "device-authorization": Terminal,
  permissions: Shield,
  theme: Palette,
  zoom: ZoomIn,
  density: Settings2,
  sidebar: MousePointer2,
  language: Languages,
  region: Globe,
  "date-time": CalendarClock,
  numbers: Percent,
  currency: Banknote,
  measurements: Ruler,
  consents: Shield,
  "data-export": Download,
  "account-deletion": UserRoundX,
  "legal-acceptance": FileText,
  "support-tickets": CircleHelp,
  "user-activity": Activity,
  activity: Activity,
  "data-management": Settings2,
}

export interface AccountSidebarNavItem {
  readonly href: string
  readonly icon: LucideIcon
  readonly label: string
  readonly subItems?: readonly ShellSidebarNavSubItem[]
}
export interface AccountSidebarNavGroup {
  readonly id: string
  readonly items: readonly AccountSidebarNavItem[]
  readonly label: string
}

export function accountSidebarNavGroups(
  translate: ShellTranslate
): readonly AccountSidebarNavGroup[] {
  const tabs = accountSectionTabs(translate)

  function section(
    href: string,
    label: string,
    icon: LucideIcon,
    entries: readonly { href: string; label: string; value: string }[]
  ): AccountSidebarNavItem {
    return {
      href,
      icon,
      label,
      ...(entries.length > 1
        ? {
            subItems: entries.map((tab) => ({
              href: tab.href,
              icon: tabIcons[tab.value] ?? LayoutDashboard,
              label: tab.label,
            })),
          }
        : {}),
    }
  }

  return [
    {
      id: "account",
      label: translate("account"),
      items: [
        {
          href: "/account",
          icon: LayoutDashboard,
          label: translate("overview"),
        },
        section("/account/profile", translate("profile"), User, tabs.profile),
        section(
          "/account/privacy-data",
          translate("privacyAndData"),
          Database,
          tabs.privacyData
        ),
      ],
    },
    {
      id: "security-and-activity",
      label: translate("securityAndActivity"),
      items: [
        section(
          "/account/security",
          translate("security"),
          Shield,
          tabs.security
        ),
        section(
          "/account/security/user-activity",
          translate("activity"),
          Activity,
          tabs.activity
        ),
      ],
    },
    {
      id: "personalization",
      label: translate("personalization"),
      items: [
        section(
          "/account/appearance",
          translate("appearance"),
          Palette,
          tabs.appearance
        ),
        section(
          "/account/language-region",
          translate("languageRegion"),
          Languages,
          tabs.languageRegion
        ),
        section(
          "/account/notifications",
          translate("notifications"),
          Bell,
          tabs.notifications
        ),
      ],
    },
    {
      id: "help-and-support",
      label: translate("helpAndSupport"),
      items: [
        {
          href: "/account/help-support",
          icon: CircleHelp,
          label: translate("helpAndSupport"),
        },
        {
          href: "/account/help-support/support-tickets",
          icon: FileText,
          label: translate("supportTickets"),
        },
      ],
    },
  ]
}

/** Build account breadcrumbs from navigation intent instead of legacy URL nesting. */
export function accountBreadcrumbItems(
  pathname: string,
  translate: ShellTranslate
): ShellBreadcrumbItem[] | undefined {
  const account = { href: "/account", label: translate("account") }
  if (pathname === account.href) return [account]
  const tickets = "/account/help-support/support-tickets"
  if (pathname.startsWith(`${tickets}/`))
    return [
      account,
      { href: tickets, label: translate("supportTickets") },
      { href: pathname, label: translate("details") },
    ]
  for (const group of accountSidebarNavGroups(translate)) {
    for (const item of group.items) {
      if (item.href === account.href) continue
      const section = { href: item.href, label: item.label }
      if (pathname === item.href) return [account, section]
      const destination = item.subItems?.find(
        (entry) => entry.href === pathname
      )
      if (destination)
        return [
          account,
          section,
          {
            href: destination.href,
            label: destination.label,
          },
        ]
    }
  }
  return undefined
}
