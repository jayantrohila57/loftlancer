"use client"

import {
  FrameDescription,
  FrameHeader,
  FrameTitle,
} from "@packages/ui/components/frame"
import type { ReactNode } from "react"
import { createContext, useContext } from "react"
import { accountFrameHeaderVisibility } from "../../utils/shell.account-page-identity.utils"

export type AccountPageIdentity = {
  readonly title: string
  readonly description: string
}
const AccountPageIdentityContext = createContext<AccountPageIdentity | null>(
  null
)

export function ShellAccountPageIdentityProvider({
  identity,
  children,
}: {
  readonly identity: AccountPageIdentity
  readonly children: ReactNode
}) {
  return (
    <AccountPageIdentityContext.Provider value={identity}>
      {children}
    </AccountPageIdentityContext.Provider>
  )
}
export function useShellAccountPageIdentity() {
  return useContext(AccountPageIdentityContext)
}

/** The page title already supplies context; do not repeat it as a section heading. */
export function ShellAccountFrameHeader({
  title,
  description,
}: AccountPageIdentity) {
  const page = useShellAccountPageIdentity()
  const { showTitle, showDescription } = accountFrameHeaderVisibility(page, {
    title,
    description,
  })
  if (!showTitle) return null
  return (
    <FrameHeader className="px-1 pb-2">
      <FrameTitle role="heading" aria-level={2}>
        {title}
      </FrameTitle>
      {showDescription && description ? (
        <FrameDescription>{description}</FrameDescription>
      ) : null}
    </FrameHeader>
  )
}
