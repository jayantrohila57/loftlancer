// The Server Action transport originally preserves Date and undefined values.
// JSON alone does not. Encode an explicit tree to preserve both without
// interpreting any user-controlled object key as a type marker.
export type StudioActionWire =
  | {
      readonly type: "primitive"
      readonly value: null | boolean | number | string
    }
  | { readonly type: "undefined" }
  | { readonly type: "date"; readonly value: string }
  | { readonly type: "array"; readonly value: readonly StudioActionWire[] }
  | {
      readonly type: "object"
      readonly value: readonly (readonly [string, StudioActionWire])[]
    }

export function encodeStudioActionValue(value: unknown): StudioActionWire {
  if (value === undefined) return { type: "undefined" }
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return { type: "primitive", value }
  }
  if (value instanceof Date) return { type: "date", value: value.toISOString() }
  if (Array.isArray(value))
    return { type: "array", value: value.map(encodeStudioActionValue) }
  if (typeof value === "object") {
    return {
      type: "object",
      value: Object.entries(value).map(([key, child]) => [
        key,
        encodeStudioActionValue(child),
      ]),
    }
  }
  throw new Error("Unsupported Studio action result.")
}

export function decodeStudioActionValue(value: StudioActionWire): unknown {
  switch (value.type) {
    case "primitive":
      return value.value
    case "undefined":
      return undefined
    case "date":
      return new Date(value.value)
    case "array":
      return value.value.map(decodeStudioActionValue)
    case "object":
      return Object.fromEntries(
        value.value.map(([key, child]) => [key, decodeStudioActionValue(child)])
      )
  }
}
