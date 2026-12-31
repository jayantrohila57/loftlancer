import type { ShellSidebarNavGroup } from "../types/shell-nav.types"

/** Flatten existing authorized navigation without losing real parent overview routes. */
export function settingsDialogGroups(groups: readonly ShellSidebarNavGroup[]) {
  return groups.map((group) => ({
    label: group.label,
    items: group.items.flatMap((item) => {
      const children =
        item.subItems?.map((child) => ({
          ...child,
          icon:
            child.href === item.href ? item.icon : (child.icon ?? item.icon),
          label: child.href === item.href ? item.label : child.label,
        })) ?? []
      return children.some((child) => child.href === item.href)
        ? children
        : [item, ...children]
    }),
  }))
}
