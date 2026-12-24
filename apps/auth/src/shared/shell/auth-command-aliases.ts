import type { ActionItem } from "@features/action"
import type { NavigationItem } from "@features/navigation"

/** Navigation-only shortcuts enrich the destination, rather than appearing twice. */
export function mergeAuthNavigationAliases(
  items: readonly NavigationItem[],
  aliases: readonly ActionItem[]
): readonly NavigationItem[] {
  return items.map((item) => ({
    ...item,
    keywords: [
      ...new Set([
        ...(item.keywords ?? []),
        ...aliases.flatMap((alias) =>
          alias.handler.kind === "href" && alias.handler.href === item.href
            ? [alias.label, ...(alias.keywords ?? [])]
            : []
        ),
      ]),
    ],
  }))
}
