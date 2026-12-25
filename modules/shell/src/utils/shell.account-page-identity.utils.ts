type PageIdentity = { readonly title: string; readonly description: string }

const normalize = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()

export function accountFrameHeaderVisibility(
  page: PageIdentity | null,
  frame: PageIdentity
) {
  const showTitle = !page || normalize(page.title) !== normalize(frame.title)
  const showDescription =
    showTitle &&
    (!page || normalize(page.description) !== normalize(frame.description))
  return { showTitle, showDescription }
}
