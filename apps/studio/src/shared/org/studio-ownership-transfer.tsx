"use client"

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
import { useState } from "react"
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
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState("")
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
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
  const selected = candidates.find((row) => row.id === selectedId)
  const totalPages = Math.max(
    1,
    Math.ceil((members.data?.total ?? 0) / (members.data?.pageSize ?? 25))
  )

  async function transfer() {
    if (!selected || busy) return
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
      setSelectedId("")
      window.location.assign(
        studioAbsolutePath(
          locale,
          studioSettingsPath(organizationSlug, "/general")
        )
      )
    } catch {
      // Toast reports the failure; no partial role changes are committed.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex max-w-lg flex-col gap-4">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          setSearch(searchInput.trim())
          setPage(1)
          setSelectedId("")
        }}
      >
        <Input
          className="min-w-0 flex-1"
          aria-label={t("organizationMembersSearch")}
          placeholder={t("organizationMembersSearch")}
          type="search"
          value={searchInput}
          maxLength={200}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <Button variant="outline" type="submit">
          {t("organizationMembersSearch")}
        </Button>
      </form>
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
      <label className="flex flex-col gap-2 text-sm">
        <span>{t("selectNewOwner")}</span>
        <select
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          disabled={
            members.isPending ||
            members.isError ||
            busy ||
            candidates.length === 0
          }
          value={selectedId}
          onChange={(event) => setSelectedId(event.target.value)}
        >
          <option value="">{t("select")}</option>
          {candidates.map((member) => (
            <option key={member.id} value={member.id}>
              {member.name || member.email}
            </option>
          ))}
        </select>
      </label>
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
              variant="outline"
              size="sm"
              disabled={members.data.page <= 1 || members.isFetching || busy}
              onClick={() => {
                setSelectedId("")
                setPage((value) => value - 1)
              }}
            >
              {t("previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={
                members.data.page >= totalPages || members.isFetching || busy
              }
              onClick={() => {
                setSelectedId("")
                setPage((value) => value + 1)
              }}
            >
              {t("next")}
            </Button>
          </div>
        </div>
      ) : null}
      <div>
        <Button
          type="button"
          disabled={!selected || busy}
          onClick={() => setConfirming(true)}
        >
          {t("transferOwnership")}
        </Button>
      </div>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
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
              disabled={busy}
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
