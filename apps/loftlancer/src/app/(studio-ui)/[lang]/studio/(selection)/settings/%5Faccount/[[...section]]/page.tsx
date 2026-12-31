import { StudioPersonalSettingsPage } from "../../../../../../../../../../../surfaces/studio/src/shared/shell/studio-personal-settings-page.server"

export default async function PersonalSettingsDirectPage({
  params,
}: {
  readonly params: Promise<{ lang: string; section?: string[] }>
}) {
  const { lang, section } = await params
  return <StudioPersonalSettingsPage lang={lang} section={section} />
}

// Personalized content uses the existing session/role guards; never prerender it.
export const instant = false
