"use client"

import { withClientRetry } from "@modules/auth"
import { securityRpc } from "@modules/security/client"
import { authClient } from "@packages/better-auth/client"
import { Button } from "@packages/ui/components/button"
import { Spinner } from "@packages/ui/components/spinner"
import { toastManager } from "@packages/ui/components/toast"
import { useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState } from "react"

import { isOrganizationOwnerRole } from "../../../utils/org.member-role"
import type { OrgProvisioningOverview } from "../../../utils/org.provisioning-readiness"
import { isOrgProvisioningReady } from "../../../utils/org.provisioning-readiness"
import { readActiveOrganizationId } from "../../../utils/org.session"
import { useOrgListOrganizations } from "../../hooks/org.hook.list-organizations"
import {
  useOrgActiveMemberRole,
  useOrgSessionActiveId,
  useOrgSessionActiveIdPending,
} from "../../hooks/org.session.client"
import { switchActiveOrganization } from "../../utils/org.switch-active.client"
import { useOrgAppPaths } from "../org.app-paths.client"

async function readBillingOverview(): Promise<OrgProvisioningOverview | null> {
  return withClientRetry(async () => {
    const result = await securityRpc.security.billing.overview()
    if (result.status !== "success" || !result.data) return null
    return result.data
  })
}

async function resumeOrgProvisioning() {
  return withClientRetry(async () => {
    const result = await securityRpc.security.org.provisioning.resume()
    if (result.status !== "success") {
      throw new Error(result.message)
    }
    return result.data
  })
}

export function useOrgCreateProvisionResume() {
  const organizationId = useOrgSessionActiveId()
  const orgResolving = useOrgSessionActiveIdPending()
  const { role, isPending: rolePending } = useOrgActiveMemberRole()
  const { data: organizations, isPending: orgsPending } =
    useOrgListOrganizations()
  const [overview, setOverview] = useState<OrgProvisioningOverview | null>(null)
  const [checking, setChecking] = useState(false)
  const [checkedOrganization, setCheckedOrganization] = useState<string | null>(
    null
  )

  const requestVersion = useRef(0)
  const isOwner = Boolean(role && isOrganizationOwnerRole(role))

  const loadOverview = useCallback(async () => {
    const version = ++requestVersion.current
    if (!organizationId) {
      setOverview(null)
      setCheckedOrganization(null)
      return
    }
    setChecking(true)
    try {
      const data = await readBillingOverview()
      if (version === requestVersion.current)
        setOverview(data?.organizationId === organizationId ? data : null)
    } catch {
      if (version === requestVersion.current) setOverview(null)
    } finally {
      if (version === requestVersion.current) {
        setCheckedOrganization(organizationId)
        setChecking(false)
      }
    }
  }, [organizationId])

  useEffect(() => {
    if (
      orgResolving ||
      orgsPending ||
      rolePending ||
      !isOwner ||
      !organizationId
    ) {
      return
    }
    void loadOverview()
  }, [
    isOwner,
    loadOverview,
    organizationId,
    orgResolving,
    orgsPending,
    rolePending,
  ])

  const showResume =
    isOwner &&
    !orgResolving &&
    !orgsPending &&
    !rolePending &&
    Boolean(organizationId) &&
    !checking &&
    overview?.organizationId === organizationId &&
    !isOrgProvisioningReady(overview)

  return {
    showResume,
    checking:
      orgResolving ||
      orgsPending ||
      rolePending ||
      Boolean(
        isOwner &&
          organizationId &&
          (checking || checkedOrganization !== organizationId)
      ),
    organizationId,
    organizations,
    overview,
    reloadOverview: loadOverview,
  }
}

function isSafeHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

export function OrgCreateProvisionResume(props: {
  readonly organizationId: string | null
  readonly organizationName?: string | null
  readonly onFinished?: () => void
  readonly returnTo?: string
}) {
  const t = useTranslations("ui")
  const paths = useOrgAppPaths()
  const [pending, setPending] = useState(false)
  const finishedUrl =
    props.returnTo && isSafeHttpUrl(props.returnTo)
      ? props.returnTo
      : paths.afterCreateUrl()

  async function onResume() {
    if (!props.organizationId || pending) return
    setPending(true)
    try {
      await toastManager.promise(
        (async () => {
          await resumeOrgProvisioning()
          await props.onFinished?.()
        })(),
        {
          loading: t("organizationProvisionResuming"),
          success: t("organizationProvisionResumed"),
          error: (error: unknown) =>
            error instanceof Error
              ? error.message
              : t("organizationProvisionResumeError"),
        }
      )
      window.location.assign(finishedUrl)
    } catch {
      // Toast reports failure.
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-medium">
        {t("organizationProvisionResumeTitle")}
      </p>
      <p className="text-sm text-muted-foreground">
        {t("organizationProvisionResumeDescription", {
          name: props.organizationName ?? t("organizations"),
        })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => void onResume()}>
          {pending ? <Spinner /> : null}{" "}
          {pending
            ? t("organizationProvisionResuming")
            : t("organizationProvisionResumeAction")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            window.location.assign(finishedUrl)
          }}
        >
          {t("organizationSettings")}
        </Button>
      </div>
    </div>
  )
}

export function OrgCreateScreenProvisionerGate({
  children,
  returnTo,
}: {
  readonly children: React.ReactNode
  readonly returnTo?: string
}) {
  const t = useTranslations("ui")
  const { data: session } = authClient.useSession()
  const resume = useOrgCreateProvisionResume()
  const { data: organizations } = useOrgListOrganizations()
  const organizationName =
    organizations?.find((org) => org.id === resume.organizationId)?.name ?? null

  useEffect(() => {
    if (!resume.showResume || !resume.organizationId) return
    if (readActiveOrganizationId(session) === resume.organizationId) return
    void switchActiveOrganization({
      organizationId: resume.organizationId,
      switchErrorMessage: t("couldNotSwitchOrganization"),
    }).catch(() => {})
  }, [resume.organizationId, resume.showResume, session, t])

  if (resume.checking) {
    return (
      <div
        role="status"
        className="flex min-h-24 items-center justify-center gap-2 text-sm text-muted-foreground"
      >
        <Spinner aria-hidden="true" />
        {t("loading")}
      </div>
    )
  }
  if (resume.showResume && resume.organizationId) {
    return (
      <OrgCreateProvisionResume
        returnTo={returnTo}
        organizationId={resume.organizationId}
        organizationName={organizationName}
        onFinished={resume.reloadOverview}
      />
    )
  }

  return children
}
