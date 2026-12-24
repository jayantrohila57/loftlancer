import type { NavigationItem } from "@features/navigation"
import {
  AlertTriangle,
  Building2,
  CreditCard,
  Home,
  Mail,
  Settings,
  Shield,
  UserCog,
  WalletCards,
} from "lucide-react"
import { studioSettingsPath } from "@/shared/org/studio-org.paths"
import type { StudioOrgAccess } from "@/shared/org/studio-org-access"

type Translate = (key: string) => string

export function studioSettingsNavigationItems(input: {
  readonly slug: string | null
  readonly access: StudioOrgAccess | null
  readonly rolePending: boolean
  readonly t: Translate
}) {
  const { slug, access, rolePending, t } = input
  if (!slug) return []
  const href = (suffix: string) => studioSettingsPath(slug, suffix)
  const hideUntilKnown = rolePending
  const canMembers = hideUntilKnown ? false : Boolean(access?.canManageMembers)
  const canInvites = hideUntilKnown
    ? false
    : Boolean(access?.canManageInvitations)
  const canBilling = hideUntilKnown ? false : Boolean(access?.canViewBilling)
  const canBillingManage = hideUntilKnown
    ? false
    : Boolean(access?.canManageBilling)
  const canOwner = hideUntilKnown
    ? false
    : Boolean(access?.canTransferOwnership)
  const canDanger = hideUntilKnown ? false : Boolean(access?.canAccessDanger)

  const canGeneral = hideUntilKnown ? false : Boolean(access?.canViewGeneral)

  const items: NavigationItem[] = [
    {
      id: "settings-workspace-home",
      href: `/${slug}`,
      label: t("home"),
      description: t("studio"),
      icon: Home,
      groupId: "studio-settings-return",
      groupLabel: t("studio"),
      order: -1,
      placements: ["sidebar"] as const,
    },
  ]
  if (canGeneral) {
    items.push({
      description: t("organizationSummary"),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/general"),
      icon: Settings,
      id: "settings-general",
      label: t("general"),
      order: 0,
      placements: ["sidebar", "command"] as const,
      keywords: [t("general"), t("organizationSettings")],
    })
  }

  if (canMembers) {
    items.push({
      description: t("organizationMembersSummary"),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/members"),
      icon: Building2,
      id: "settings-members",
      label: t("organizationMembers"),
      order: 10,
      placements: ["sidebar", "command"] as const,
      keywords: [t("organizationMembers")],
    })
  }
  if (canInvites) {
    items.push({
      description: t("organizationInvitationsSummary"),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/invitations"),
      icon: Mail,
      id: "settings-invitations",
      label: t("organizationInvitations"),
      order: 20,
      placements: ["sidebar", "command"] as const,
      keywords: [t("organizationInvitations")],
    })
  }

  if (hideUntilKnown ? false : Boolean(access?.canViewRoles)) {
    items.push({
      description: t("organizationRolesDescription"),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/roles"),
      icon: Shield,
      id: "settings-roles",
      label: t("organizationRoles"),
      order: 30,
      placements: ["sidebar", "command"] as const,
      keywords: [t("organizationRoles")],
    })
  }

  if (!hideUntilKnown && access?.canEditGeneral) {
    items.push(
      {
        description: t("organizationManagementHistoryDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/history"),
        icon: Shield,
        id: "settings-history",
        label: t("organizationManagementHistory"),
        order: 36,
        placements: ["sidebar", "command"] as const,
        keywords: ["audit", "history"],
      },
      {
        description: t("organizationSecuritySettingsDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/security"),
        icon: Shield,
        id: "settings-security",
        label: t("organizationSecuritySettings"),
        order: 35,
        placements: ["sidebar", "command"] as const,
        keywords: [t("organizationSecuritySettings"), "SSO", "OIDC", "SAML"],
      }
    )
  }

  if (canBilling) {
    items.push(
      {
        description: t("billingOverviewDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/billing"),
        icon: CreditCard,
        id: "settings-billing",
        label: t("billing"),
        order: 40,
        placements: ["sidebar", "command"] as const,
        keywords: [t("billing"), t("subscription"), t("invoices")],
      },
      {
        description: t("subscriptionOverviewDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/billing/subscription"),
        icon: CreditCard,
        id: "settings-billing-subscription",
        label: t("subscription"),
        order: 40,
        parentId: "settings-billing",
        placements: ["sidebar", "command"] as const,
        keywords: [t("subscription")],
      },
      {
        description: t("billingPlansDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/billing/plans"),
        icon: WalletCards,
        id: "settings-billing-plans",
        label: t("availablePlans"),
        order: 41,
        parentId: "settings-billing",
        placements: ["sidebar", "command"] as const,
        keywords: [t("availablePlans")],
      },
      {
        description: t("billingUsageEntitlementsDescription"),
        groupId: "studio-settings",
        groupLabel: t("organizationSettings"),
        href: href("/billing/usage-entitlements"),
        icon: WalletCards,
        id: "settings-billing-usage-entitlements",
        label: t("usageAndEntitlements"),
        order: 42,
        parentId: "settings-billing",
        placements: ["sidebar", "command"] as const,
        keywords: [t("usageAndEntitlements")],
      }
    )
    if (canBillingManage) {
      items.push(
        {
          description: t("billingPaymentMethodsDescription"),
          groupId: "studio-settings",
          groupLabel: t("organizationSettings"),
          href: href("/billing/payment-methods"),
          icon: CreditCard,
          id: "settings-billing-payment-methods",
          label: t("paymentMethods"),
          order: 43,
          parentId: "settings-billing",
          placements: ["sidebar", "command"] as const,
          keywords: [t("paymentMethods")],
        },
        {
          description: t("paymentHistory"),
          groupId: "studio-settings",
          groupLabel: t("organizationSettings"),
          href: href("/billing/payment-history"),
          icon: CreditCard,
          id: "settings-billing-payment-history",
          label: t("paymentHistory"),
          order: 44,
          parentId: "settings-billing",
          placements: ["sidebar", "command"] as const,
          keywords: [t("paymentHistory")],
        },
        {
          description: t("billingInvoicesDescription"),
          groupId: "studio-settings",
          groupLabel: t("organizationSettings"),
          href: href("/billing/invoices"),
          icon: CreditCard,
          id: "settings-billing-invoices",
          label: t("invoices"),
          order: 45,
          parentId: "settings-billing",
          placements: ["sidebar", "command"] as const,
          keywords: [t("invoices")],
        },
        {
          description: t("billingDetailsDescription"),
          groupId: "studio-settings",
          groupLabel: t("organizationSettings"),
          href: href("/billing/details"),
          icon: CreditCard,
          id: "settings-billing-details",
          label: t("billingDetails"),
          order: 46,
          parentId: "settings-billing",
          placements: ["sidebar", "command"] as const,
          keywords: [t("billingDetails")],
        }
      )
    }
  }

  if (canOwner) {
    items.push({
      description: t("transferOwnershipDescription"),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/ownership"),
      icon: UserCog,
      id: "settings-ownership",
      label: t("transferOwnership"),
      order: 50,
      placements: ["sidebar", "command"] as const,
      keywords: [t("transferOwnership")],
    })
  }
  if (canDanger) {
    items.push({
      description: t(
        access?.isOwner
          ? "dangerZoneDescription"
          : "organizationMemberAccessDescription"
      ),
      groupId: "studio-settings",
      groupLabel: t("organizationSettings"),
      href: href("/danger"),
      icon: AlertTriangle,
      id: "settings-danger",
      label: t(access?.isOwner ? "dangerZone" : "organizationMemberAccess"),
      order: 60,
      placements: ["sidebar", "command"] as const,
      keywords: [t("dangerZone")],
    })
  }

  return items
}
