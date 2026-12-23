import { ArrowRight, Building2, MailOpen } from "lucide-react"
import { Link } from "@/shared/i18n/studio.i18n"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import type { LangPageProps } from "@/shared/types/studio.app.types"

export async function StudioOnboardingWelcome({ params }: LangPageProps) {
  const t = await getServerTranslations(params, "ui")
  const choices = [
    {
      href: "/onboarding/organization",
      icon: Building2,
      title: t("onboardingWelcomeCreate"),
      description: t("onboardingWelcomeCreateDescription"),
    },
    {
      href: "/onboarding/join",
      icon: MailOpen,
      title: t("onboardingWelcomeJoin"),
      description: t("onboardingWelcomeJoinDescription"),
    },
  ] as const
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-background px-5 py-12 sm:px-6">
      <div className="w-full max-w-xl space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {t("onboarding")}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("onboardingWelcomeTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("onboardingWelcomeDescription")}
          </p>
        </div>
        <div className="space-y-3">
          {choices.map(({ href, icon: Icon, title, description }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-4 rounded-xl border bg-card p-4 text-card-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-sm text-muted-foreground">
                  {description}
                </span>
              </span>
              <ArrowRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 rtl:rotate-180"
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
