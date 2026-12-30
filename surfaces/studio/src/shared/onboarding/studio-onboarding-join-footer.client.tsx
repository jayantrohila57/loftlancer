"use client"
import { authClient } from "@packages/better-auth/client"
import { useQuery } from "@packages/react-query"
import { Button } from "@packages/ui/components/button"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link, usePathname } from "@/shared/i18n/studio.i18n"

export function StudioOnboardingJoinFooter() {
  const t = useTranslations("ui")
  const pathname = usePathname()
  const finish = pathname.endsWith("/finish")
  const organizations = useQuery({
    queryKey: ["join-onboarding", "organizations"],
    queryFn: async () => {
      const result = await authClient.organization.list()
      if (result.error) throw new Error(result.error.message)
      return result.data ?? []
    },
    refetchOnWindowFocus: true,
  })
  return (
    <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-5 py-3 sm:px-6">
      <Button
        render={<Link href={finish ? "/onboarding/join" : "/onboarding"} />}
        variant="outline"
      >
        <ArrowLeft aria-hidden />
        {t("previous")}
      </Button>
      {finish ? (
        <Button type="submit" form="join-onboarding-finish">
          {t("joinFinishAction")}
        </Button>
      ) : (
        <Button
          disabled={!organizations.data?.length}
          render={
            organizations.data?.length ? (
              <Link href="/onboarding/join/finish" />
            ) : undefined
          }
        >
          {t("next")}
          <ArrowRight aria-hidden />
        </Button>
      )}
    </footer>
  )
}
