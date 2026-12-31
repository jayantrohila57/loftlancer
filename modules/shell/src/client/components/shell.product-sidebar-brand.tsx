import { brand } from "@packages/brand"
import { ShipCargo } from "lucide-react"

/** Same mark/wordmark as the existing Loftlancer public and onboarding headers. */
export function ShellProductSidebarBrand() {
  return (
    <div
      data-slot="shell-sidebar-brand"
      className="flex min-w-0 flex-1 items-center gap-2 px-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
    >
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"
      >
        <ShipCargo className="size-4" />
      </span>
      <span className="min-w-0 truncate text-sm font-semibold group-data-[collapsible=icon]:sr-only">
        {brand.name}
      </span>
    </div>
  )
}
