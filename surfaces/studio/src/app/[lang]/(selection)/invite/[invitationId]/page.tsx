import { readOrgInvitationPreview } from "@modules/org/server"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioInviteResponse } from "@/shared/org/studio-invite-response"
import { StudioPageSection } from "@/shared/shell/studio-page-section"
import type { LangPageProps } from "@/shared/types/studio.app.types"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../../../../auth/src/shared/api/app-read.server"

export default async function StudioInvitePage({
  params,
}: LangPageProps & {
  params: Promise<{ lang: string; invitationId: string }>
}) {
  const { lang, invitationId } = await params
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}/invite/${invitationId}`,
  })
  const storedPreview = usesUnifiedAppApi()
    ? await readAppApi<Awaited<ReturnType<typeof readOrgInvitationPreview>>>(
        "invitation-preview",
        { invitationId }
      )
    : await readOrgInvitationPreview(invitationId)
  // A guessed invitation ID must never expose another recipient’s address.
  const preview =
    storedPreview?.email.toLowerCase() === session.user.email.toLowerCase()
      ? storedPreview
      : null
  const t = await getServerTranslations(params, "ui")
  return (
    <StudioPageSection
      title={t("organizationInvitations")}
      description={t("receivedInvitationsDescription")}
    >
      <StudioInviteResponse invitationId={invitationId} preview={preview} />
    </StudioPageSection>
  )
}
