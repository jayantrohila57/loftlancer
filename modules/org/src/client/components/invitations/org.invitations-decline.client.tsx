"use client"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@packages/ui/components/alert-dialog"
import { Button } from "@packages/ui/components/button"
import { Spinner } from "@packages/ui/components/spinner"
import { useTranslations } from "next-intl"
import { useInvitations } from "./org.invitations-context.client"
export function InvitationDeclineDialog() {
  const t = useTranslations("ui")
  const { declineTarget, busy, setDeclineTarget, confirmDecline, error } =
    useInvitations()
  return (
    <AlertDialog
      open={Boolean(declineTarget)}
      onOpenChange={(open) => {
        if (!busy && !open) setDeclineTarget(null)
      }}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("declineInvitationConfirm")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("declineInvitationDescription", {
              organization:
                declineTarget?.organizationName ?? declineTarget?.id ?? "",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogClose
            render={<Button variant="outline" disabled={busy !== null} />}
          >
            {t("cancel")}
          </AlertDialogClose>
          <Button
            variant="destructive"
            disabled={busy !== null}
            onClick={() => {
              void confirmDecline()
            }}
          >
            {busy ? <Spinner /> : null}{" "}
            {busy ? t("decliningInvitation") : t("declineInvitation")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
