"use client"

import { Button } from "@packages/ui/components/button"
import { useSidebar } from "@packages/ui/components/sidebar"
import {
  Tooltip,
  TooltipPopup,
  TooltipTrigger,
} from "@packages/ui/components/tooltip"
import { PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { useTranslations } from "next-intl"

export function ShellSidebarToggle() {
  const t = useTranslations("ui")
  const { isMobile, open, openMobile, toggleSidebar } = useSidebar()
  const expanded = isMobile ? openMobile : open
  const Icon = expanded ? PanelLeftClose : PanelLeftOpen
  const label = expanded ? t("collapseSidebar") : t("expandSidebar")
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            aria-label={label}
            title={label}
            aria-expanded={expanded}
            data-slot="shell-sidebar-collapse-toggle"
            onClick={toggleSidebar}
          />
        }
      >
        <Icon aria-hidden="true" className="size-4 rtl:rotate-180" />
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  )
}
