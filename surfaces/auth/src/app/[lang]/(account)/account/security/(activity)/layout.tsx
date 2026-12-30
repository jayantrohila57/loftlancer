import { Activity } from "lucide-react"
import type { ReactNode } from "react"
import { getServerTranslations } from "@/shared/i18n/auth.i18n.server"
import { AuthAccountSectionLayout } from "@/shared/shell/auth-account-section-layout"
import type { LangLayoutProps } from "@/shared/types/auth.app.types"

export default async function AuthAccountActivityLayout({
  children,
  params,
}: {
  readonly children: ReactNode
  readonly params: LangLayoutProps["params"]
}) {
  const t = await getServerTranslations(params, "ui")
  return (
    <AuthAccountSectionLayout
      description={t("activityCategorySummary")}
      icon={Activity}
      section="activity"
      title={t("activity")}
    >
      {children}
    </AuthAccountSectionLayout>
  )
}
