import StudioInterceptedSettingsPage from "../../../../../../../../../../../../surfaces/studio/src/shared/shell/studio-intercepted-settings-page.server"

export default function SettingsOverlayRoute({
  params,
  searchParams,
}: {
  readonly params: Promise<{ lang: string; org: string }>
  readonly searchParams: Promise<{ page?: string }>
}) {
  return (
    <StudioInterceptedSettingsPage
      params={params.then((value) => ({
        ...value,
        section: ["billing", "usage-entitlements"],
      }))}
      searchParams={searchParams}
    />
  )
}

// Personalized content uses the existing session/role guards; never prerender it.
export const instant = false
