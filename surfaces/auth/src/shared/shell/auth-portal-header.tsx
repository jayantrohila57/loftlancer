import { SiteMarketingBar, SiteMarketingHeaderActions } from "@features/shell"
import { brand } from "@packages/brand"
import { ShipCargo } from "lucide-react"
import { Suspense } from "react"
import { Link } from "@/shared/i18n/auth.i18n"
import { HeaderLanguageSelector } from "@/shared/shell/auth-header-language-selector"

function Brand() {
  return (
    <>
      <ShipCargo aria-hidden className="size-5 shrink-0" />
      {brand.name}
    </>
  )
}

export function AuthPortalHeader() {
  return (
    <SiteMarketingBar
      brand={
        <Suspense
          fallback={
            <span className="inline-flex shrink-0 items-center gap-2 font-medium text-sidebar-foreground">
              <Brand />
            </span>
          }
        >
          <Link
            className="inline-flex shrink-0 items-center gap-2 font-medium text-sidebar-foreground"
            href="/"
          >
            <Brand />
          </Link>
        </Suspense>
      }
      trailing={
        <SiteMarketingHeaderActions
          languageSelector={<HeaderLanguageSelector />}
        />
      }
    />
  )
}
