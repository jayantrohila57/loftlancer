export type DecimalParseOptions = {
  locale?: string
  maxFractionDigits?: number
  allowNegative?: boolean
}

export type DecimalParseResult =
  | { status: "empty" }
  | { status: "incomplete" }
  | { status: "invalid"; reason: "syntax" | "negative" | "fraction" }
  | { status: "valid"; decimal: string }

/** Locale determines the decimal separator, while editable digits remain ASCII. */
export function getDecimalSeparator(locale = "en-US"): string {
  return (
    new Intl.NumberFormat(locale, { numberingSystem: "latn" })
      .formatToParts(1.1)
      .find((part) => part.type === "decimal")?.value ?? "."
  )
}

/** Parse a complete draft without rounding or converting it to a JavaScript number. */
export function parseDecimalInput(
  draft: string,
  {
    locale = "en-US",
    maxFractionDigits,
    allowNegative = true,
  }: DecimalParseOptions = {}
): DecimalParseResult {
  if (
    maxFractionDigits !== undefined &&
    (!Number.isSafeInteger(maxFractionDigits) || maxFractionDigits < 0)
  ) {
    throw new RangeError(
      "maxFractionDigits must be a non-negative safe integer"
    )
  }

  const text = draft.trim()
  if (text.length === 0) return { status: "empty" }
  const negative = text.startsWith("-")
  if (negative && !allowNegative)
    return { status: "invalid", reason: "negative" }
  const magnitude = negative ? text.slice(1) : text
  const separator = getDecimalSeparator(locale)
  const parts = magnitude.split(separator)
  const whole = parts[0] ?? ""
  const fraction = parts[1]
  if (
    parts.length > 2 ||
    !/^[0-9]*$/.test(whole) ||
    (fraction !== undefined && !/^[0-9]*$/.test(fraction))
  ) {
    return { status: "invalid", reason: "syntax" }
  }
  if (fraction !== undefined && maxFractionDigits === 0) {
    return { status: "invalid", reason: "fraction" }
  }
  if (magnitude === "" || fraction === "") return { status: "incomplete" }
  if (
    fraction !== undefined &&
    maxFractionDigits !== undefined &&
    fraction.length > maxFractionDigits
  ) {
    return { status: "invalid", reason: "fraction" }
  }

  const integer = whole.replace(/^0+(?=[0-9])/, "") || "0"
  const isZero = !/[1-9]/.test(integer + (fraction ?? ""))
  const sign = negative && !isZero ? "-" : ""
  return {
    status: "valid",
    decimal: `${sign}${integer}${fraction === undefined ? "" : `.${fraction}`}`,
  }
}
