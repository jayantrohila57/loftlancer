"use client"

import { SelectField } from "@features/field-kit/fields/select"
import { TextField } from "@features/field-kit/fields/text"
import { FormKit } from "@features/form-kit"
import type { OrgProductRoleId } from "@modules/org"
import { resolveOrgProductRole } from "@modules/org"
import { authClient } from "@packages/better-auth/client"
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
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@packages/ui/components/avatar"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import { Skeleton } from "@packages/ui/components/skeleton"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { z } from "zod"
import { listStudioManagementMembers } from "./studio-org-management.actions.server"

type Member = Awaited<
  ReturnType<typeof listStudioManagementMembers>
>["members"][number]
type Change =
  | { member: Member; role: Exclude<OrgProductRoleId, "owner"> }
  | { member: Member; role: null }

export function StudioMembers({
  organizationId,
  organizationSlug,
  actorUserId,
  role,
}: {
  readonly organizationId: string
  readonly organizationSlug: string
  readonly actorUserId: string
  readonly role: string
}) {
  const t = useTranslations("ui")
  const lang = useLocale()
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [change, setChange] = useState<Change | null>(null)
  const [busy, setBusy] = useState(false)
  const actor = resolveOrgProductRole(role)
  const elevated = actor === "owner" || actor === "admin"
  const label = (value: OrgProductRoleId) =>
    ({
      owner: t("organizationRoleOwner"),
      admin: t("organizationRoleAdmin"),
      manager: t("organizationRoleManager"),
      member: t("organizationRoleMember"),
    })[value]
  const data = useQuery({
    queryKey: ["org", "members", organizationId, search, page],
    queryFn: () =>
      listStudioManagementMembers({
        lang,
        slug: organizationSlug,
        organizationId,
        search,
        page,
      }),
  })
  const result = data.data
  const totalPages = Math.max(
    1,
    Math.ceil((result?.total ?? 0) / (result?.pageSize ?? 25))
  )

  async function applyChange() {
    if (!change || busy) return
    setBusy(true)
    try {
      const pending = (async () => {
        const response = change.role
          ? await authClient.organization.updateMemberRole({
              organizationId,
              memberId: change.member.id,
              role: change.role,
            })
          : await authClient.organization.removeMember({
              organizationId,
              memberIdOrEmail: change.member.id,
            })
        if (response.error)
          throw new Error(
            response.error.message || t("organizationMembersRoleUpdateError")
          )
      })()
      await toastManager.promise(pending, {
        loading: t(
          change.role
            ? "organizationMembersRoleUpdating"
            : "organizationMembersRemoveSending"
        ),
        success: t(
          change.role
            ? "organizationMembersRoleUpdated"
            : "organizationMembersRemoved"
        ),
        error: (error: unknown) =>
          error instanceof Error
            ? error.message
            : t("organizationMembersRoleUpdateError"),
      })
      setChange(null)
      await data.refetch()
    } catch {
      // Error toast preserves the confirmation state.
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <FormKit
        className="flex flex-wrap items-center gap-2"
        lang={lang}
        schema={z.object({ search: z.string().max(200) })}
        defaultValues={{ search: "" }}
        fallbackError={t("operationFailed")}
        onSubmit={({ search: value }) => {
          setSearch(value.trim())
          setPage(1)
        }}
      >
        {({ control }) => (
          <>
            <FormKit.Field
              name="search"
              control={control}
              render={({ field, fieldState }) => (
                <TextField
                  {...FormKit.bindField({ field, fieldState })}
                  className="min-w-0 flex-1"
                  hideLabel
                  type="search"
                  label={t("organizationMembersSearch")}
                  placeholder={t("organizationMembersSearch")}
                  maxLength={200}
                />
              )}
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
      {data.isPending ? (
        <div className="space-y-2">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-14 w-full" />
          ))}
        </div>
      ) : null}
      {data.isError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {t("organizationMembersLoadError")}
          </p>
          <Button variant="outline" onClick={() => void data.refetch()}>
            {t("tryAgain")}
          </Button>
        </div>
      ) : null}
      {result && !data.isError ? (
        <>
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {t("organizationMembersCount", { count: result.total })}
          </p>
          {result.members.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              {t(
                search
                  ? "organizationMembersSearchEmpty"
                  : "organizationMembersEmpty"
              )}
            </p>
          ) : null}
          <ul className="divide-y divide-border">
            {result.members.map((row) => {
              const displayName = row.name.trim() || row.email
              const memberRole = resolveOrgProductRole(row.role)
              const isSelf = row.userId === actorUserId
              const mayEdit =
                !isSelf &&
                memberRole !== "owner" &&
                (elevated || memberRole !== "admin")
              const roleOptions = elevated
                ? (["member", "manager", "admin"] as const)
                : (["member", "manager"] as const)
              return (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <Avatar className="size-9">
                    <AvatarImage alt="" src={row.image ?? undefined} />
                    <AvatarFallback>
                      {displayName.slice(0, 1).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-32 flex-1">
                    <p className="font-medium break-words">
                      {displayName}
                      {isSelf ? (
                        <span className="text-muted-foreground">
                          {` (${t("organizationMembersYou")})`}
                        </span>
                      ) : null}
                    </p>
                    {displayName !== row.email ? (
                      <p className="text-sm break-all text-muted-foreground">
                        {row.email}
                      </p>
                    ) : null}
                  </div>
                  {mayEdit ? (
                    <div className="flex max-w-full flex-wrap items-center gap-2">
                      <SelectField
                        className="w-auto min-w-28"
                        value={memberRole}
                        disabled={busy}
                        size="sm"
                        hideLabel
                        label={`${t("organizationMembersRoleColumn")}: ${displayName}`}
                        options={roleOptions.map((option) => ({
                          value: option,
                          label: label(option),
                        }))}
                        onValueChange={(next) => {
                          const allowed = roleOptions.find(
                            (option) => option === next
                          )
                          if (allowed && allowed !== memberRole)
                            setChange({ member: row, role: allowed })
                        }}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        aria-label={`${t("organizationMembersRemove")}: ${displayName}`}
                        onClick={() => setChange({ member: row, role: null })}
                      >
                        {t("organizationMembersRemove")}
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="secondary">{label(memberRole)}</Badge>
                  )}
                </li>
              )
            })}
          </ul>
          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
              <span className="text-sm text-muted-foreground">
                {t("organizationMemberPage", {
                  page: result.page,
                  total: totalPages,
                })}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  disabled={result.page <= 1 || data.isFetching}
                  onClick={() => setPage(result.page - 1)}
                >
                  {t("previous")}
                </Button>
                <Button
                  variant="outline"
                  disabled={result.page >= totalPages || data.isFetching}
                  onClick={() => setPage(result.page + 1)}
                >
                  {t("next")}
                </Button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
      <AlertDialog
        open={Boolean(change)}
        onOpenChange={(open) => {
          if (!open && !busy) setChange(null)
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t(
                change?.role
                  ? "organizationMembersRoleColumn"
                  : "organizationMembersRemove"
              )}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {change
                ? change.role
                  ? t("organizationMemberRoleConfirm", {
                      name: change.member.name.trim() || change.member.email,
                      role: label(change.role),
                    })
                  : t("organizationMemberRemovalConfirm", {
                      name: change.member.name.trim() || change.member.email,
                    })
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose disabled={busy}>{t("cancel")}</AlertDialogClose>
            <Button
              variant={change?.role ? "default" : "destructive"}
              loading={busy}
              disabled={busy || !change}
              onClick={() => void applyChange()}
            >
              {t(change?.role ? "submit" : "organizationMembersRemove")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  )
}
