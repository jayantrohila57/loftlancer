"use client"

import { FormKit } from "@features/form-kit"

import { isOrganizationOwnerRole } from "@modules/org"
import { useQuery } from "@packages/react-query"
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
import { Input } from "@packages/ui/components/input"
import { Spinner } from "@packages/ui/components/spinner"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { z } from "zod"
import { studioAbsolutePath, studioSettingsPath } from "./studio-org.paths"
import {
  listStudioManagementMembers,
  transferStudioOwnership,
} from "./studio-org-management.actions.server"

export function StudioOwnershipTransfer({
  isOwner,
  organizationId,
  organizationSlug,
}: {
  readonly organizationId: string
  readonly organizationSlug: string
  readonly isOwner: boolean
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [selectionRevision, setSelectionRevision] = useState(0)
  const [confirmedId, setConfirmedId] = useState("")
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const transferInFlight = useRef(false)
  const members = useQuery({
    queryKey: ["org", "ownership-candidates", organizationId, search, page],
    enabled: isOwner,
    queryFn: () =>
      listStudioManagementMembers({
        lang: locale,
        slug: organizationSlug,
        organizationId,
        search,
        page,
      }),
  })

  if (!isOwner) {
    return (
      <p className="text-sm text-muted-foreground">
        {t("transferOwnershipOwnerOnly")}
      </p>
    )
  }

  const candidates = (members.data?.members ?? []).filter(
    (row) => !isOrganizationOwnerRole(row.role)
  )
  const selected = candidates.find((row) => row.id === confirmedId)
  const totalPages = Math.max(
    1,
    Math.ceil((members.data?.total ?? 0) / (members.data?.pageSize ?? 25))
  )

  async function transfer() {
    if (
      !isOwner ||
      !selected ||
      !confirming ||
      busy ||
      transferInFlight.current
    )
      return
    transferInFlight.current = true
    setBusy(true)
    try {
      await toastManager.promise(
        (async () => {
          await transferStudioOwnership({
            lang: locale,
            slug: organizationSlug,
            organizationId,
            targetMemberId: selected.id,
          })
        })(),
        {
          loading: t("transferringOwnership"),
          success: t("ownershipTransferred"),
          error: (err: unknown) =>
            err instanceof Error ? err.message : t("couldNotTransferOwnership"),
        }
      )
      setConfirming(false)
      setConfirmedId("")
      setSelectionRevision((value) => value + 1)
      window.location.assign(
        studioAbsolutePath(
          locale,
          studioSettingsPath(organizationSlug, "/general")
        )
      )
    } catch {
      // Toast reports the failure; no partial role changes are committed.
    } finally {
      transferInFlight.current = false
      setBusy(false)
    }
  }

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <FormKit
        className="flex flex-wrap gap-2"
        lang={locale}
        schema={z.object({ search: z.string().max(200) })}
        defaultValues={{ search: "" }}
        fallbackError={t("operationFailed")}
        onSubmit={({ search: value }) => {
          setSearch(value.trim())
          setPage(1)
          setConfirming(false)
          setConfirmedId("")
          setSelectionRevision((revision) => revision + 1)
        }}
      >
        {({ register }) => (
          <>
            <Input
              {...register("search")}
              className="min-w-0 flex-1"
              aria-label={t("organizationMembersSearch")}
              placeholder={t("organizationMembersSearch")}
              type="search"
              maxLength={200}
            />
            <FormKit.Submit
              variant="outline"
              pendingChildren={t("organizationMembersSearch")}
            >
              {t("organizationMembersSearch")}
            </FormKit.Submit>
          </>
        )}
      </FormKit>
      {members.isPending ? <Spinner className="size-5" /> : null}
      {members.isError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {t("organizationMembersLoadError")}
          </p>
          <Button variant="outline" onClick={() => void members.refetch()}>
            {t("tryAgain")}
          </Button>
        </div>
      ) : null}
      {members.isSuccess && candidates.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t(
            search
              ? "organizationMembersSearchEmpty"
              : "transferOwnershipNoMembers"
          )}
        </p>
      ) : null}
      <FormKit
        key={selectionRevision}
        className="flex flex-col gap-4"
        lang={locale}
        schema={z.object({
          memberId: z
            .string()
            .refine(
              (id) => candidates.some((row) => row.id === id),
              t("selectNewOwner")
            ),
        })}
        defaultValues={{ memberId: "" }}
        isPending={busy}
        fallbackError={t("couldNotTransferOwnership")}
        onSubmit={({ memberId }) => {
          if (
            !isOwner ||
            busy ||
            !candidates.some((row) => row.id === memberId)
          )
            return
          setConfirmedId(memberId)
          setConfirming(true)
        }}
      >
        {({ register, watch, resetField, formState }) => {
          const picked = candidates.find((row) => row.id === watch("memberId"))
          return (
            <>
              <label className="flex flex-col gap-2 text-sm">
                <span>{t("selectNewOwner")}</span>
                <select
                  {...register("memberId")}
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                  disabled={
                    members.isPending ||
                    members.isError ||
                    busy ||
                    candidates.length === 0
                  }
                  aria-invalid={Boolean(formState.errors.memberId) || undefined}
                  aria-describedby={
                    formState.errors.memberId
                      ? "ownership-candidate-error"
                      : undefined
                  }
                >
                  <option value="">{t("select")}</option>
                  {candidates.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name || member.email}
                    </option>
                  ))}
                </select>
              </label>
              {formState.errors.memberId?.message ? (
                <p
                  id="ownership-candidate-error"
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {formState.errors.memberId.message}
                </p>
              ) : null}
              {totalPages > 1 && members.data ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">
                    {t("organizationMemberPage", {
                      page: members.data.page,
                      total: totalPages,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        members.data.page <= 1 || members.isFetching || busy
                      }
                      onClick={() => {
                        resetField("memberId")
                        setPage((value) => value - 1)
                      }}
                    >
                      {t("previous")}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        members.data.page >= totalPages ||
                        members.isFetching ||
                        busy
                      }
                      onClick={() => {
                        resetField("memberId")
                        setPage((value) => value + 1)
                      }}
                    >
                      {t("next")}
                    </Button>
                  </div>
                </div>
              ) : null}
              <div>
                <FormKit.Submit
                  disabled={!picked || busy}
                  pendingChildren={t("transferOwnership")}
                >
                  {t("transferOwnership")}
                </FormKit.Submit>
              </div>
            </>
          )
        }}
      </FormKit>
      <AlertDialog
        open={confirming}
        onOpenChange={(open) => {
          setConfirming(open)
          if (!open) setConfirmedId("")
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("transferOwnership")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("transferOwnershipConfirm", {
                name: selected?.name || selected?.email || "",
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose disabled={busy}>{t("cancel")}</AlertDialogClose>
            <Button
              type="button"
              disabled={busy || !selected}
              onClick={() => void transfer()}
            >
              {busy ? t("transferringOwnership") : t("transferOwnership")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  )
}
