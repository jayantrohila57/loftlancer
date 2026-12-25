"use client"

import { Button } from "@packages/ui/components/button"
import { CommandShortcut } from "@packages/ui/components/command"
import { cn } from "@packages/ui/lib/utils"
import { SearchIcon } from "lucide-react"
import { useShellCommandMenu } from "./shell.command-menu.context"

export function ShellCommandMenuTrigger({
  containerResponsive = false,
}: {
  readonly containerResponsive?: boolean
} = {}) {
  const commandMenu = useShellCommandMenu()

  if (commandMenu === undefined) {
    return null
  }

  const { labels, openPalette, registerTrigger } = commandMenu

  return (
    <Button
      aria-label={labels.triggerLabel}
      className={cn(
        "inline-flex size-9 shrink-0 justify-center gap-0 rounded-lg px-0 text-muted-foreground shadow-none",
        containerResponsive
          ? "@min-[60rem]/shell:h-8 @min-[60rem]/shell:w-52 @min-[60rem]/shell:justify-start @min-[60rem]/shell:gap-2 @min-[60rem]/shell:rounded-full @min-[60rem]/shell:bg-border @min-[60rem]/shell:px-2"
          : "sm:h-8 sm:w-auto sm:max-w-xs sm:gap-2 sm:rounded-full sm:bg-border sm:px-2 md:min-w-52 md:justify-start"
      )}
      ref={registerTrigger}
      onClick={() => {
        openPalette()
      }}
      size="sm"
      type="button"
      variant="ghost"
    >
      <SearchIcon aria-hidden="true" className="size-4 shrink-0 opacity-72" />
      <span
        className={cn(
          "hidden min-w-0 flex-1 truncate text-left font-normal",
          containerResponsive ? "@min-[60rem]/shell:inline" : "md:inline"
        )}
      >
        {labels.placeholder}
      </span>
      <CommandShortcut
        className={cn(
          "hidden",
          containerResponsive
            ? "@min-[60rem]/shell:inline-flex"
            : "md:inline-flex"
        )}
      >
        {labels.footerOpenShortcut}
      </CommandShortcut>
    </Button>
  )
}
