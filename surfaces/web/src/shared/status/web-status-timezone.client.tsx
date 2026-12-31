"use client"

import { SelectField } from "@features/field-kit/fields/select"
import { defaultI18nTimeZone } from "@features/i18n"
import { useFormatter, useTranslations } from "next-intl"
import { useEffect, useState } from "react"

const STORAGE_KEY = "loftlancer.status.timezone"

export const WEB_STATUS_TIMEZONE_OPTIONS = [
  { value: "America/New_York", labelKey: "newYork" },
  { value: "America/Chicago", labelKey: "chicago" },
  { value: "America/Denver", labelKey: "denver" },
  { value: "America/Los_Angeles", labelKey: "losAngeles" },
  { value: "UTC", labelKey: "utc" },
  { value: "Europe/London", labelKey: "london" },
  { value: "Europe/Paris", labelKey: "paris" },
  { value: "Asia/Kolkata", labelKey: "kolkata" },
  { value: "Asia/Tokyo", labelKey: "tokyo" },
] as const

/** Local storage and custom events are untrusted; only supported IANA zones can be formatted. */
export function normalizeStatusTimezone(value: unknown): string {
  return typeof value === "string" &&
    WEB_STATUS_TIMEZONE_OPTIONS.some((option) => option.value === value)
    ? value
    : defaultI18nTimeZone
}

function publishTimezone(value: string): void {
  document.documentElement.dataset.statusTimezone = value
  window.dispatchEvent(
    new CustomEvent("loftlancer:status-timezone", { detail: value })
  )
}

type WebStatusTimezoneSelectInput = {
  readonly options: typeof WEB_STATUS_TIMEZONE_OPTIONS
}

export function WebStatusTimezoneSelect({
  options,
}: WebStatusTimezoneSelectInput) {
  const t = useTranslations("statusPage")
  const [value, setValue] = useState(defaultI18nTimeZone)

  useEffect(() => {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(STORAGE_KEY)
    } catch {
      // Storage may be unavailable in private or restricted browser contexts.
    }
    const resolved = normalizeStatusTimezone(stored)
    setValue(resolved)
    publishTimezone(resolved)
  }, [])

  return (
    <SelectField
      className="w-[9rem]"
      size="sm"
      hideLabel
      label={t("timezoneLabel")}
      placeholder="UTC"
      options={options.map(({ value, labelKey }) => ({
        value,
        label: t(`timezoneOptions.${labelKey}`),
      }))}
      onValueChange={(next) => {
        if (!next) return
        const resolved = normalizeStatusTimezone(next)
        setValue(resolved)
        try {
          window.localStorage.setItem(STORAGE_KEY, resolved)
        } catch {
          // The current selection still works if persistence is unavailable.
        }
        publishTimezone(resolved)
      }}
      value={value}
    />
  )
}

export function useStatusTimezone(): string {
  const [timezone, setTimezone] = useState(defaultI18nTimeZone)

  useEffect(() => {
    const read = () =>
      normalizeStatusTimezone(document.documentElement.dataset.statusTimezone)
    setTimezone(read())

    const onChange = (event: Event) => {
      const custom = event as CustomEvent<string>
      setTimezone(normalizeStatusTimezone(custom.detail ?? read()))
    }
    window.addEventListener("loftlancer:status-timezone", onChange)
    return () =>
      window.removeEventListener("loftlancer:status-timezone", onChange)
  }, [])

  return timezone
}

export function WebStatusUpdatedAt({
  isoDate,
  prefix,
  emptyLabel,
}: {
  readonly isoDate: string | null
  readonly prefix: string
  readonly emptyLabel: string
}) {
  const timezone = useStatusTimezone()
  const format = useFormatter()

  if (!isoDate) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>
  }

  const formatted = format.dateTime(new Date(isoDate), {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  })

  return (
    <p className="text-sm text-muted-foreground">
      {prefix} {formatted}
    </p>
  )
}
