"use client"

import type { ReactNode } from "react"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react"
import { usePathname, useRouter } from "@/shared/i18n/studio.i18n"

const OverlayReturnContext = createContext<((fallback: string) => void) | null>(
  null
)

export function StudioSettingsOverlayRoot({
  children,
  settings,
}: {
  readonly children: ReactNode
  readonly settings?: ReactNode
}) {
  const path = usePathname()
  const router = useRouter()
  const lastBackground = useRef<string | null>(null)
  const lastFocus = useRef<HTMLElement | null>(null)
  const returning = useRef(false)
  useEffect(() => {
    if (path === "/settings" || path.startsWith("/settings/")) return
    if (!path.startsWith("/") || path.startsWith("//")) return
    const rememberLocation = () => {
      lastBackground.current = `${path}${window.location.search}${window.location.hash}`
    }
    rememberLocation()
    let frame: number | undefined
    if (returning.current) {
      returning.current = false
      frame = requestAnimationFrame(() => {
        const el = lastFocus.current
        if (el?.isConnected) el.focus({ preventScroll: true })
        else
          document
            .querySelector<HTMLElement>("main")
            ?.focus({ preventScroll: true })
      })
    }
    function rememberFocus(event: FocusEvent) {
      if (
        !(event.target instanceof HTMLElement) ||
        event.target.closest('[role="dialog"]')
      )
        return
      const menuTrigger = event.target.closest('[role="menu"]')
        ? document.querySelector<HTMLElement>(
            '[data-slot="menu-trigger"][aria-expanded="true"]'
          )
        : null
      lastFocus.current = menuTrigger ?? event.target
    }
    document.addEventListener("focusin", rememberFocus)
    document.addEventListener("pointerdown", rememberLocation, true)
    document.addEventListener("keydown", rememberLocation, true)
    return () => {
      document.removeEventListener("focusin", rememberFocus)
      document.removeEventListener("pointerdown", rememberLocation, true)
      document.removeEventListener("keydown", rememberLocation, true)
      if (frame !== undefined) cancelAnimationFrame(frame)
    }
  }, [path])
  const close = useCallback(
    (fallback: string) => {
      returning.current = true
      router.replace(lastBackground.current ?? fallback)
    },
    [router]
  )
  return (
    <OverlayReturnContext.Provider value={close}>
      {children}
      {settings}
    </OverlayReturnContext.Provider>
  )
}

export function useStudioSettingsOverlayClose() {
  return useContext(OverlayReturnContext)
}
