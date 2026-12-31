"use client"

import {
  Dialog,
  DialogDescription,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@packages/ui/components/dialog"
import { cn } from "@packages/ui/lib/utils"
import type { ReactNode } from "react"
import { useCallback, useEffect, useRef } from "react"
import type { ShellSidebarNavGroup } from "../types/shell-nav.types"
import { isShellSidebarSubItemActive } from "../utils/shell-nav.utils"
import { settingsDialogGroups } from "../utils/shell-settings-dialog-nav"
import { useShellNavigation } from "./shell.navigation-context"

/** Route-backed settings presentation. Existing leaf routes own their content and authorization. */
export function ShellSettingsDialog({
  children,
  title,
  description,
  groups,
  onClose,
  replaceNavigation = false,
}: {
  readonly children: ReactNode
  readonly title: string
  readonly description: string
  readonly groups: readonly ShellSidebarNavGroup[]
  readonly onClose: () => void
  readonly replaceNavigation?: boolean
}) {
  const { Link, usePathname } = useShellNavigation()
  const pathname = usePathname()
  const heading = useRef<HTMLHeadingElement>(null)
  const navigation = useRef<HTMLElement>(null)
  const revealCurrent = useCallback(() => {
    const nav = navigation.current
    const active = nav?.querySelector('[aria-current="page"]')
    if (!nav || !active) return
    const bounds = nav.getBoundingClientRect()
    const target = active.getBoundingClientRect()
    // Center a clipped current item, rather than aligning with an edge that
    // can clip again once fonts settle or a compact viewport wraps labels.
    if (target.top < bounds.top || target.bottom > bounds.bottom) {
      nav.scrollTop +=
        target.top - bounds.top - (bounds.height - target.height) / 2
    }
  }, [])
  // Dialog portals can mount after their host; handle that moment as well as route changes.
  const bindNavigation = useCallback(
    (node: HTMLElement | null) => {
      navigation.current = node
      if (!node) return
      const frame = requestAnimationFrame(revealCurrent)
      return () => {
        cancelAnimationFrame(frame)
        navigation.current = null
      }
    },
    [revealCurrent]
  )
  useEffect(() => {
    if (!pathname) return
    const frame = requestAnimationFrame(revealCurrent)
    return () => cancelAnimationFrame(frame)
  }, [pathname, revealCurrent])
  const visibleGroups = settingsDialogGroups(groups)
  const destinations = visibleGroups.flatMap((group) => group.items)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogPopup
        bottomStickOnMobile={false}
        initialFocus={heading}
        className="h-[86dvh] w-[min(68rem,calc(100vw-2rem))] max-w-none overflow-hidden rounded-xl bg-sidebar max-sm:h-[90dvh]"
      >
        <DialogHeader className="shrink-0 gap-1 px-4 py-3 pe-12 max-sm:pb-3">
          <DialogTitle
            ref={heading}
            tabIndex={-1}
            className="text-base font-semibold outline-none"
          >
            {title}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {description}
          </DialogDescription>
        </DialogHeader>
        <div
          className="flex min-h-0 min-w-0 flex-1 max-sm:flex-col"
          data-settings-dialog="true"
        >
          <nav
            aria-label={title}
            ref={bindNavigation}
            className="w-[clamp(11rem,25%,15rem)] shrink-0 overflow-y-auto overscroll-contain px-2 pb-2 max-sm:max-h-[30dvh] max-sm:w-full"
          >
            <div className="grid gap-2">
              {visibleGroups.map((group) => (
                <section
                  key={group.label}
                  aria-label={group.label}
                  className="min-w-0"
                >
                  <h3 className="px-2 py-1 text-xs font-medium text-muted-foreground">
                    {group.label}
                  </h3>
                  <ul className="grid gap-0.5">
                    {group.items.map((item) => {
                      const active = isShellSidebarSubItemActive(
                        pathname,
                        item.href,
                        destinations
                      )
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            replace={replaceNavigation}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-8 min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring",
                              active &&
                                "bg-accent font-medium text-accent-foreground"
                            )}
                          >
                            <item.icon
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                            <span className="min-w-0 break-words">
                              {item.label}
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ))}
            </div>
          </nav>
          <div
            data-settings-dialog-content="true"
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-tl-xl border border-border bg-background max-sm:rounded-tl-none [&_[data-settings-redundant-nav]]:hidden [&_[data-slot=shell-sub-header]]:bg-background"
          >
            {children}
          </div>
        </div>
      </DialogPopup>
    </Dialog>
  )
}
