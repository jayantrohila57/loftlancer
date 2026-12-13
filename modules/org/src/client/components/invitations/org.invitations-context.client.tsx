"use client"
import { authClient } from "@packages/better-auth/client"
import { toastManager } from "@packages/ui/components/toast"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react"
import { isOrgInvitationEmailVerificationError } from "../../../utils/org.invitation-email-verification"
import { isInvitationAcceptable } from "../../../utils/validation/org.invitation-role"
import type { InvitationCounts } from "./org.invitations-pagination.client"
import { useInvitationPages } from "./org.invitations-pagination.client"

export type Invitation = {
  id: string
  organizationName?: string | null
  role?: string | null
  status?: string
  expiresAt: Date | string
  createdAt?: Date | string
  organizationType?: "freelancer" | "studio" | "agency" | "company" | null
  description?: string | null
}
export type InvitationOptions = {
  readonly fillAvailableSpace?: boolean
  readonly onAccepted?: (
    data: unknown,
    invitationId: string
  ) => void | Promise<void>
  readonly returnToCurrentPage?: boolean
  readonly paginated?: boolean
}
function useInvitationState({
  fillAvailableSpace = false,
  onAccepted,
  returnToCurrentPage = false,
  paginated = false,
}: InvitationOptions) {
  const t = useTranslations("ui")
  const { data: session, isPending: sessionPending } = authClient.useSession()
  const signedInEmail = session?.user.email?.trim() ?? null
  const [allInvitations, setInvitations] = useState<Invitation[]>([])
  const [typeFilter, setTypeFilter] = useState("")
  useEffect(() => {
    function syncFilter() {
      const type = new URLSearchParams(window.location.search).get("type") ?? ""
      setTypeFilter(
        ["freelancer", "studio", "agency", "company"].includes(type) ? type : ""
      )
    }
    syncFilter()
    window.addEventListener("popstate", syncFilter)
    return () => window.removeEventListener("popstate", syncFilter)
  }, [])
  function selectType(type: string) {
    const url = new URL(window.location.href)
    if (type) url.searchParams.set("type", type)
    else url.searchParams.delete("type")
    window.history.pushState(null, "", url)
    setTypeFilter(type)
  }
  const pages = useInvitationPages(paginated, signedInEmail, typeFilter)
  const [savedCounts, setSavedCounts] = useState<{
    email: string
    counts: InvitationCounts
  } | null>(null)
  const currentCounts = pages.data?.pages[0]?.counts
  useEffect(() => {
    if (signedInEmail && currentCounts)
      setSavedCounts({ email: signedInEmail, counts: currentCounts })
  }, [signedInEmail, currentCounts])
  const counts =
    currentCounts ??
    (savedCounts && savedCounts.email === signedInEmail
      ? savedCounts.counts
      : undefined)
  const invitations = paginated
    ? (pages.data?.pages.flatMap((page) => page.items) ?? [])
    : allInvitations
  const [listLoading, setListLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [joinedRecovery, setJoinedRecovery] = useState<{
    id: string
    data: unknown
  } | null>(null)
  const [declineTarget, setDeclineTarget] = useState<Invitation | null>(null)
  const [acceptTarget, setAcceptTarget] = useState<Invitation | null>(null)
  const [verifyRequired, setVerifyRequired] = useState(false)
  const load = useCallback(async () => {
    if (paginated) {
      const result = await pages.refetch()
      if (result.error) {
        setError(t("invitationsLoadError"))
        return false
      }
      setError(null)
      return true
    }
    setListLoading(true)
    try {
      const result = await authClient.organization.listUserInvitations()
      if (result.error)
        throw new Error(result.error.message || t("invitationsLoadError"))
      const pending = (result.data ?? []).filter((item: Invitation) =>
        isInvitationAcceptable({
          status: item.status ?? "pending",
          expiresAt: item.expiresAt,
        })
      )
      setInvitations(pending)
      setError(null)
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : t("invitationsLoadError"))
      return false
    } finally {
      setListLoading(false)
    }
  }, [paginated, pages.refetch, t])
  useEffect(() => {
    if (!paginated) void load().catch(() => setError(t("invitationsLoadError")))
  }, [load, paginated, t])
  useEffect(() => {
    if (sessionPending) return
    if (!session?.user) {
      setInvitations([])
      setError(null)
    }
  }, [session?.user, sessionPending])
  const loading = paginated ? sessionPending || pages.isLoading : listLoading
  async function respond(id: string, accept: boolean): Promise<boolean> {
    setBusy(id)
    let joined = false
    let acceptedData: unknown
    try {
      const result = accept
        ? await authClient.organization.acceptInvitation({ invitationId: id })
        : await authClient.organization.rejectInvitation({ invitationId: id })
      if (result.error) {
        if (accept && isOrgInvitationEmailVerificationError(result.error)) {
          setVerifyRequired(true)
          setError(null)
          return false
        }
        throw new Error(result.error.message || t("invitationActionError"))
      }
      setVerifyRequired(false)
      await toastManager.promise(
        (async () => {
          if (accept) {
            joined = true
            acceptedData = result.data
            await onAccepted?.(result.data, id)
          }
          setError(null)
          await load()
        })(),
        {
          loading: accept ? t("acceptingInvitation") : t("decliningInvitation"),
          success: accept ? t("invitationAccepted") : t("invitationDeclined"),
          error: (err: unknown) =>
            joined
              ? t("invitationJoinedSetupFailed")
              : err instanceof Error
                ? err.message
                : t("invitationActionError"),
        }
      )
      return true
    } catch (err) {
      if (joined) {
        await load()
        setJoinedRecovery({ id, data: acceptedData })
      }
      setError(
        joined
          ? t("invitationJoinedSetupFailed")
          : err instanceof Error
            ? err.message
            : t("invitationActionError")
      )
      return false
    } finally {
      setBusy(null)
    }
  }
  async function retryJoinedOrganization() {
    if (!joinedRecovery || busy || !onAccepted) return
    setBusy(joinedRecovery.id)
    try {
      await toastManager.promise(
        Promise.resolve().then(() =>
          onAccepted(joinedRecovery.data, joinedRecovery.id)
        ),
        {
          loading: t("loading"),
          success: t("invitationAccepted"),
          error: t("invitationJoinedSetupFailed"),
        }
      )
      setJoinedRecovery(null)
      setError(null)
    } catch {
      setError(t("invitationJoinedSetupFailed"))
    } finally {
      setBusy(null)
    }
  }
  async function confirmAccept() {
    if (!acceptTarget || busy) return
    const id = acceptTarget.id
    setAcceptTarget(null)
    await respond(id, true)
  }
  async function confirmDecline() {
    if (!declineTarget || busy) return
    const id = declineTarget.id
    setDeclineTarget(null)
    await respond(id, false)
  }
  async function refreshInvitations() {
    try {
      await toastManager.promise(
        (async () => {
          if (!(await load())) throw new Error(t("invitationsLoadError"))
        })(),
        {
          loading: t("invitationsRefreshing"),
          success: t("invitationsRefreshed"),
          error: t("invitationsLoadError"),
        }
      )
    } catch {
      // The toast and page error already report the failure.
    }
  }
  return {
    joinedNeedsRecovery: Boolean(joinedRecovery),
    retryJoinedOrganization,
    fillAvailableSpace,
    returnToCurrentPage,
    paginated,
    signedInEmail,
    sessionPending,
    session,
    typeFilter,
    selectType,
    counts,
    invitations,
    error,
    setError,
    busy,
    acceptTarget,
    setAcceptTarget,
    confirmAccept,
    declineTarget,
    setDeclineTarget,
    pages,
    loading,
    respond,
    confirmDecline,
    refreshInvitations,
    verifyRequired,
  }
}
type InvitationState = ReturnType<typeof useInvitationState>
const Context = createContext<InvitationState | null>(null)
export function InvitationProvider({
  children,
  ...options
}: InvitationOptions & { children: ReactNode }) {
  const value = useInvitationState(options)
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useInvitations() {
  const value = useContext(Context)
  if (!value) throw new Error("Missing InvitationProvider")
  return value
}
