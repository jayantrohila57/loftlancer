"use client"

import { Button } from "@packages/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@packages/ui/components/empty"
import Shell from "@packages/ui/components/shell"
import { ArrowLeft, CircleAlert, FileQuestion, RefreshCw } from "lucide-react"
import { useTranslations } from "next-intl"

import { Link } from "@/shared/i18n/auth.i18n"
import { AccountPageSection } from "./account-page-section"
import { AuthErrorReference } from "./auth-error-reference.client"
import { AuthRouteBoundaryPanel } from "./auth-route-boundary-panel.client"

/** Where route chrome comes from — error UI only fills the content slot. */
export type AuthRouteBoundarySurface = "root" | "portal" | "chrome"

export type AuthRouteChromeTier = "account" | "section"

type AuthRouteBoundaryProps = {
  readonly chromeTier?: AuthRouteChromeTier
  readonly errorDigest?: string
  readonly onRetry?: () => void
  readonly surface: AuthRouteBoundarySurface
  readonly variant: "error" | "not-found"
}

function AuthRoutePortalFallback({
  errorDigest,
  fillViewport = false,
  onRetry,
  variant,
}: {
  readonly errorDigest?: string
  readonly fillViewport?: boolean
  readonly onRetry?: () => void
  readonly variant: "error" | "not-found"
}) {
  const t = useTranslations("routeBoundaries")
  const tUi = useTranslations("ui")

  const title = variant === "error" ? t("errorTitle") : t("notFoundTitle")
  const description =
    variant === "error" ? t("errorDescription") : t("notFoundDescription")
  const Icon = variant === "error" ? CircleAlert : FileQuestion

  return (
    <Shell.Section
      className={fillViewport ? "min-h-svh" : undefined}
      variant="center"
    >
      <Shell.Stack variant="form">
        <Empty
          className="w-full px-6 py-10 sm:px-10 sm:py-12"
          role={variant === "error" ? "alert" : "status"}
        >
          <EmptyHeader>
            <EmptyMedia className="mb-2 size-12 rounded-xl" variant="icon">
              <Icon aria-hidden className="size-5" />
            </EmptyMedia>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onRetry ? (
                <Button onClick={onRetry} type="button">
                  <RefreshCw aria-hidden />
                  {tUi("tryAgain")}
                </Button>
              ) : null}
              <Button
                onClick={() => window.history.back()}
                type="button"
                variant="outline"
              >
                <ArrowLeft aria-hidden />
                {tUi("goBack")}
              </Button>
            </div>
            {variant === "not-found" ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button render={<Link href="/sign-in" />} variant="outline">
                  {tUi("signIn")}
                </Button>
                <Button render={<Link href="/account" />} variant="outline">
                  {tUi("account")}
                </Button>
              </div>
            ) : null}
          </EmptyContent>
        </Empty>
      </Shell.Stack>
      {variant === "error" ? (
        <div className="fixed inset-x-0 bottom-0 px-4 py-4">
          <AuthErrorReference digest={errorDigest} />
        </div>
      ) : null}
    </Shell.Section>
  )
}

function AuthRouteRootFallback({
  errorDigest,
  onRetry,
  variant,
}: {
  readonly errorDigest?: string
  readonly onRetry?: () => void
  readonly variant: "error" | "not-found"
}) {
  return (
    <AuthRoutePortalFallback
      errorDigest={errorDigest}
      fillViewport
      onRetry={onRetry}
      variant={variant}
    />
  )
}

export function AuthRouteBoundary({
  chromeTier = "section",
  errorDigest,
  onRetry,
  surface,
  variant,
}: AuthRouteBoundaryProps) {
  if (surface === "root") {
    return (
      <AuthRouteRootFallback
        errorDigest={errorDigest}
        onRetry={onRetry}
        variant={variant}
      />
    )
  }

  if (surface === "portal") {
    return (
      <AuthRoutePortalFallback
        errorDigest={errorDigest}
        onRetry={onRetry}
        variant={variant}
      />
    )
  }

  const panel = (
    <AuthRouteBoundaryPanel
      errorDigest={errorDigest}
      onRetry={onRetry}
      showSectionHome={chromeTier === "section"}
      variant={variant}
    />
  )

  if (chromeTier === "account") {
    return <AccountPageSection>{panel}</AccountPageSection>
  }

  return panel
}
