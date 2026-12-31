import StudioInterceptedSettingsPage from "../../../../../../../../../../../surfaces/studio/src/shared/shell/studio-intercepted-settings-page.server"

export default function PersonalOverlayRoute({
  params,
  searchParams,
}: {
  readonly params: Promise<{ lang: string; section?: string[] }>
  readonly searchParams: Promise<{ page?: string }>
}) {
  return (
    <StudioInterceptedSettingsPage
      params={params.then((value) => ({ ...value, org: "_account" }))}
      searchParams={searchParams}
    />
  )
}

// Personalized content uses the existing session/role guards; never prerender it.
export const instant = false
