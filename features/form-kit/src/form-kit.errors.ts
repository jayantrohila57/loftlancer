import type { FieldErrors, FieldPath, FieldValues } from "react-hook-form"

/** Walk RHF's nested error tree without following input element references. */
export function firstInvalidField<TInput extends FieldValues>(
  errors: FieldErrors<TInput>
): FieldPath<TInput> | undefined {
  const visited = new WeakSet<object>()
  function find(value: unknown, path: string): string | undefined {
    if (!value || typeof value !== "object") return undefined
    if (visited.has(value)) return undefined
    visited.add(value)
    if (path && "type" in value && typeof value.type === "string") return path
    for (const [name, entry] of Object.entries(value)) {
      if (name === "root" || name === "") continue
      const result = find(entry, path ? `${path}.${name}` : name)
      if (result) return result
    }
    return undefined
  }
  return find(errors, "") as FieldPath<TInput> | undefined
}

/** Zod uses an empty path for cross-field issues; show them at the form root. */
export function formErrorMessage<TInput extends FieldValues>(
  errors: FieldErrors<TInput>
) {
  const serverKey = "server"
  const rootIssue: unknown = errors[""]
  if (errors.root?.[serverKey]?.message) return errors.root[serverKey].message
  if (errors.root?.message) return errors.root.message
  if (
    rootIssue &&
    typeof rootIssue === "object" &&
    "message" in rootIssue &&
    typeof rootIssue.message === "string"
  )
    return rootIssue.message
  return undefined
}
