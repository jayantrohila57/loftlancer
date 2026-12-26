import type {
  DecimalParseOptions,
  DecimalParseResult,
} from "../fields/decimal-value"
import { parseDecimalInput } from "../fields/decimal-value"

export type CurrencyDisplayOptions = DecimalParseOptions & {
  /** ISO-style three-letter currency code; caller owns the allowed currency set. */
  currency: string
}

export type CurrencyDisplayResult =
  | Exclude<DecimalParseResult, { status: "valid" }>
  | { status: "valid"; decimal: string; formatted: string }

/**
 * Format a valid decimal without rounding or converting its magnitude to Number.
 * Use Intl only to position the currency, sign, group separators and decimal part;
 * localize each fractional digit individually to avoid precision loss.
 */
export function formatCurrencyDraft(
  draft: string,
  {
    currency,
    locale = "en-US",
    maxFractionDigits,
    allowNegative,
  }: CurrencyDisplayOptions
): CurrencyDisplayResult {
  const parsed = parseDecimalInput(draft, {
    locale,
    ...(maxFractionDigits !== undefined ? { maxFractionDigits } : {}),
    ...(allowNegative !== undefined ? { allowNegative } : {}),
  })
  if (parsed.status !== "valid") return parsed

  const negative = parsed.decimal.startsWith("-")
  const [whole = "0", fraction = ""] = parsed.decimal
    .replace(/^-/, "")
    .split(".")
  const currencyFormatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "code",
  })
  const digits = Math.max(
    fraction.length,
    currencyFormatter.resolvedOptions().minimumFractionDigits ?? 0
  )
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: digits ? 1 : 0,
    maximumFractionDigits: digits ? 1 : 0,
  })
  const localDigit = new Intl.NumberFormat(locale, { useGrouping: false })
  const localizedFraction = [...fraction.padEnd(digits, "0")]
    .map((digit) => localDigit.format(Number(digit)))
    .join("")
  // The only Number magnitude is signed zero, which preserves a negative
  // sign for amounts between -1 and 0 when the whole part is zero.
  const integer =
    negative && whole === "0" ? -0 : BigInt(`${negative ? "-" : ""}${whole}`)
  const formatted = formatter
    .formatToParts(integer)
    .map((part) => (part.type === "fraction" ? localizedFraction : part.value))
    .join("")

  return { ...parsed, formatted }
}
