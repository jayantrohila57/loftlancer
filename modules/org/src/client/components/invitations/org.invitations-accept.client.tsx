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

export function InvitationAcceptDialog() {
  const t = useTranslations("ui")
  const { acceptTarget, busy, setAcceptTarget, confirmAccept, error } =
    useInvitations()
  return (
    <AlertDialog
      open={Boolean(acceptTarget)}
      onOpenChange={(open) => {
        if (!busy && !open) setAcceptTarget(null)
      }}
    >
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("acceptInvitationConfirm")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("acceptInvitationDescription", {
              organization:
                acceptTarget?.organizationName ?? acceptTarget?.id ?? "",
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
          <Button disabled={busy !== null} onClick={() => void confirmAccept()}>
            {busy ? <Spinner /> : null}{" "}
            {busy ? t("acceptingInvitation") : t("acceptInvitation")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  )
}
