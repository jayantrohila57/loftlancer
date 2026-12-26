"use client"

import { useShellNavigation } from "@features/shell"
import { cn } from "@packages/ui/lib/utils"
import type { LucideIcon } from "lucide-react"
import { ChevronRight, ExternalLink } from "lucide-react"

export interface ShellAccountDestination {
  readonly href: string
  readonly label: string
  readonly description?: string
  readonly icon: LucideIcon
  readonly external?: boolean
}

export function ShellAccountDestinationList({
  items,
  className,
}: {
  readonly items: readonly ShellAccountDestination[]
  readonly className?: string
}) {
  const { Link } = useShellNavigation()
  return (
    <ul className={cn("divide-y divide-border", className)}>
      {items.map(({ href, label, description, icon: Icon, external }) => {
        const contents = (
          <>
            <Icon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="block text-sm font-medium text-foreground">
                {label}
              </span>
              {description ? (
                <span className="block text-xs wrap-break-word text-muted-foreground">
                  {description}
                </span>
              ) : null}
            </span>
            {external ? (
              <ExternalLink
                aria-hidden
                className="size-3.5 shrink-0 text-muted-foreground"
              />
            ) : (
              <ChevronRight
                aria-hidden
                className="size-4 shrink-0 text-muted-foreground"
              />
            )}
          </>
        )
        const rowClass =
          "flex min-w-0 items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px]"
        return (
          <li key={href} className="min-w-0">
            {external ? (
              <a
                className={rowClass}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {contents}
              </a>
            ) : (
              <Link href={href} className={rowClass}>
                {contents}
              </Link>
            )}
          </li>
        )
      })}
    </ul>
  )
}
