"use client"

import type { ReactNode } from "react"
import { createContext, useContext } from "react"

const AuthSupportEmailContext = createContext<string | undefined>(undefined)

export function AuthSupportEmailProvider({
  children,
  email,
}: {
  readonly children: ReactNode
  readonly email?: string
}) {
  return (
    <AuthSupportEmailContext.Provider value={email}>
      {children}
    </AuthSupportEmailContext.Provider>
  )
}

export function useAuthSupportEmail() {
  return useContext(AuthSupportEmailContext)
}
