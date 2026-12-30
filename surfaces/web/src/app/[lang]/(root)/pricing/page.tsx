import Shell from "@packages/ui/components/shell"
import { Skeleton } from "@packages/ui/components/skeleton"
import type { Metadata } from "next"
import { Suspense } from "react"
import {
  getServerTranslations,
  initRequestI18n,
} from "@/shared/i18n/web.i18n.server"
import { WebSitePricingSection } from "@/shared/marketing/web-site-pricing-section"
import type { LangPageProps } from "@/shared/types/web.app.types"

export const instant = false

export async function generateMetadata({
  params,
}: LangPageProps): Promise<Metadata> {
  await initRequestI18n(params)
  const t = await getServerTranslations(params, "pricingPage")
  return {
    title: t("title"),
    description: t("subtitle"),
  }
}

export default async function PricingPage({
  params,
  searchParams,
}: LangPageProps & {
  searchParams: Promise<{ plan?: string | string[] }>
}) {
  return (
    <Shell.Section variant="site">
      <Suspense
        fallback={
          <div
            aria-busy="true"
            className="mx-auto grid w-full gap-2 px-4 py-8 sm:px-6 md:grid-cols-2 xl:grid-cols-4"
          >
            {["starter", "pro", "studio", "enterprise"].map((tier) => (
              <Skeleton className="h-96 w-full" key={tier} />
            ))}
          </div>
        }
      >
        <WebSitePricingSection params={params} searchParams={searchParams} />
      </Suspense>
    </Shell.Section>
  )
}
