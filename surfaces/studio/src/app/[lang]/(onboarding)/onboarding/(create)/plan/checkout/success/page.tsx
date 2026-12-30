import { completeStudioOnboardingPlanCheckout } from "@/shared/onboarding/studio-onboarding.actions.server"
import type { LangPageProps } from "@/shared/types/studio.app.types"

export default async function OnboardingPage({ params }: LangPageProps) {
  const { lang } = await params
  await completeStudioOnboardingPlanCheckout(lang)
  const t = await getTranslations("ui")
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <CircleCheck
        aria-hidden
        className="size-12 text-green-600 dark:text-green-400"
      />
      <h2 className="text-xl font-semibold">
        {t("onboardingPaymentSetupSuccessTitle")}
      </h2>
      <p className="max-w-md text-sm text-muted-foreground">
        {t("onboardingPaymentSetupSuccessDescription")}
      </p>
    </div>
  )
}

import { CircleCheck } from "lucide-react"
import { getTranslations } from "next-intl/server"
