"use client"

import { ToastProvider } from "@packages/ui/components/toast"
import type { ReactNode } from "react"
import { usePathname } from "@/shared/i18n/studio.i18n"

export function StudioToastProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isOnboarding =
    pathname === "/onboarding" || pathname.startsWith("/onboarding/")
  return (
    <ToastProvider position={isOnboarding ? "top-right" : "bottom-center"}>
      {children}
    </ToastProvider>
  )
}
