"use client"

import { Button } from "@packages/ui/components/button"
import { Group, GroupSeparator } from "@packages/ui/components/group"
import { Input } from "@packages/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@packages/ui/components/input-group"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@packages/ui/components/select"
import {
  Tooltip,
  TooltipPopup,
  TooltipProvider,
  TooltipTrigger,
} from "@packages/ui/components/tooltip"
import {
  CheckCircle2Icon,
  EyeIcon,
  EyeOffIcon,
  LoaderCircleIcon,
  SearchIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"
import type { Ref } from "react"
import { useEffect, useId, useRef, useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"
import { defineFieldPlugin, requiredIssue } from "./contract"

export const PHONE_CALLING_CODES = [
  "+1",
  "+44",
  "+61",
  "+64",
  "+49",
  "+33",
  "+81",
  "+86",
  "+91",
  "+971",
] as const

export function getPasswordStrength(value: string): string {
  if (!value) return "Enter a password"
  const categories = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^a-zA-Z0-9]/].filter(
    (pattern) => pattern.test(value)
  ).length
  if (value.length >= 12 && categories >= 3) return "Strength: strong"
  if (value.length >= 8 && categories >= 2) return "Strength: moderate"
  return "Strength: weak"
}

type FieldAsyncStatus = "idle" | "checking" | "valid" | "invalid"
export type AdvancedTextProps = FieldBaseProps &
  FieldValueProps<string> & {
    type?:
      | "text"
      | "email"
      | "tel"
      | "url"
      | "search"
      | "password"
      | "avatar-url"
    inputType?: "text" | "email" | "tel" | "url" | "search" | "password"
    placeholder?: string
    showStrength?: boolean
    defaultCallingCode?: string
    asyncStatus?: FieldAsyncStatus
    asyncStatusLabels?: { checking?: string; valid?: string; invalid?: string }
    ref?: Ref<HTMLInputElement>
    messages?: Record<string, string>
  }
export function AdvancedTextField({
  type = "text",
  name,
  label,
  description,
  placeholder,
  required = false,
  disabled = false,
  hidden = false,
  readOnly = false,
  loading = false,
  inputType = "text",
  showStrength = false,
  defaultCallingCode,
  asyncStatus = "idle",
  asyncStatusLabels,
  value: propValue,
  defaultValue,
  onValueChange,
  onBlur,
  ref,
  error,
  locale,
  dir,
  id: propId,
  className,
  hideLabel,
  messages,
}: AdvancedTextProps) {
  const localized = useFieldKitLocalization({ locale, dir })
  const t = (key: string) =>
    messages?.[key] ?? localized.t(`loftlancer.text.${key}`, key)
  const [local, setLocal] = useState(defaultValue ?? "")
  const value = propValue ?? local
  const rootRef = useRef<HTMLInputElement | null>(null)
  function setRef(element: HTMLInputElement | null) {
    rootRef.current = element
    if (typeof ref === "function") ref(element)
    else if (ref) ref.current = element
  }
  function change(next: string) {
    if (propValue === undefined) setLocal(next)
    onValueChange?.(next)
  }
  const generatedId = useId()
  const id = propId ?? generatedId
  const [visible, setVisible] = useState(false)
  const [emptyCallingCode, setEmptyCallingCode] = useState(
    defaultCallingCode ?? "+1"
  )
  useEffect(() => {
    if (defaultCallingCode !== undefined) {
      setEmptyCallingCode(defaultCallingCode)
    }
  }, [defaultCallingCode])
  const nativeType =
    type === "text" ? inputType : type === "avatar-url" ? "url" : type
  const isPassword = nativeType === "password"
  const isSearch = nativeType === "search"
  const isTel = nativeType === "tel"
  const isUrl = nativeType === "url"
  const isAvatarUrl = type === "avatar-url"
  const showAsyncStatus = asyncStatus !== "idle"
  const watchedValue = value
  const [imageStatus, setImageStatus] = useState<
    "idle" | "checking" | "valid" | "invalid"
  >("idle")
  useEffect(() => {
    if (!isAvatarUrl || typeof watchedValue !== "string" || !watchedValue) {
      setImageStatus("idle")
      return
    }
    let active = true
    let image: HTMLImageElement | undefined
    setImageStatus("checking")
    const timer = window.setTimeout(() => {
      try {
        if (new URL(watchedValue).protocol !== "https:") throw new Error()
      } catch {
        if (active) setImageStatus("invalid")
        return
      }
      image = new Image()
      image.onload = () => {
        if (active) setImageStatus("valid")
      }
      image.onerror = () => {
        if (active) setImageStatus("invalid")
      }
      image.src = watchedValue
    }, 500)
    return () => {
      active = false
      window.clearTimeout(timer)
      if (image) {
        image.onload = null
        image.onerror = null
        image.src = ""
      }
    }
  }, [isAvatarUrl, watchedValue])
  useEffect(() => {
    if (isPassword && !watchedValue) setVisible(false)
  }, [isPassword, watchedValue])
  if (hidden) return null
  const inactive = disabled || loading

  function renderAsyncStatusIcon(status: FieldAsyncStatus) {
    const statusLabel =
      status === "checking"
        ? asyncStatusLabels?.checking
        : status === "valid"
          ? asyncStatusLabels?.valid
          : asyncStatusLabels?.invalid
    return (
      <span
        role="status"
        aria-label={statusLabel}
        aria-hidden={statusLabel ? undefined : true}
      >
        {status === "checking" ? (
          <LoaderCircleIcon className="size-4 animate-spin" />
        ) : status === "valid" ? (
          <CheckCircle2Icon className="size-4 text-success" />
        ) : (
          <XCircleIcon className="size-4 text-destructive" />
        )}
      </span>
    )
  }

  const callingCodes = PHONE_CALLING_CODES
  const matchedCode = [...callingCodes]
    .sort((a, b) => b.length - a.length)
    .find((code) => value.startsWith(code))
  const callingCode = value ? (matchedCode ?? "") : emptyCallingCode
  const phoneValue = matchedCode
    ? value.slice(matchedCode.length).trimStart()
    : value
  const hasHttpsPrefix =
    !value ||
    value.startsWith("https://") ||
    !/^[a-z][a-z0-9+.-]*:\/\//i.test(value)
  const urlValue = value.startsWith("https://") ? value.slice(8) : value
  const describedBy =
    [
      description && `${id}-description`,
      error && `${id}-error`,
      isPassword && showStrength && `${id}-strength`,
    ]
      .filter(Boolean)
      .join(" ") || undefined
  const controlProps = {
    name,
    ref: setRef,
    onBlur,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      change(event.currentTarget.value),
    id,
    value,
    type: isPassword && visible ? ("text" as const) : nativeType,
    placeholder,
    disabled: inactive,
    readOnly,
    required,
    "aria-required": required,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": describedBy,
  }
  const strength = getPasswordStrength(value)
  return (
    <FieldShell
      id={id}
      label={label}
      description={description}
      required={required}
      disabled={inactive}
      loading={loading}
      error={error}
      locale={locale}
      dir={dir}
      className={className}
      hideLabel={hideLabel}
    >
      {() => (
        <>
          {isTel ? (
            <Group aria-label={t("telephoneNumber")} className="w-full">
              <span id={`${id}-calling-code`} className="sr-only">
                {t("countryCallingCode")}
              </span>
              <Select
                value={callingCode}
                items={[
                  { value: "", label: t("other") },
                  ...callingCodes.map((code) => ({
                    value: code,
                    label: code,
                  })),
                ]}
                disabled={inactive || readOnly}
                onValueChange={(code) => {
                  if (code === null) return
                  setEmptyCallingCode(code)
                  if (phoneValue)
                    change(`${code}${code ? " " : ""}${phoneValue}`)
                }}
              >
                <SelectTrigger
                  aria-label={t("countryCallingCode")}
                  aria-labelledby={`${id}-calling-code`}
                  className="w-auto min-w-16 shrink-0 px-2.5"
                >
                  <SelectValue className="flex-none whitespace-nowrap" />
                </SelectTrigger>
                <SelectPopup>
                  <SelectItem value="">{t("other")}</SelectItem>
                  {callingCodes.map((code) => (
                    <SelectItem key={code} value={code}>
                      {code}
                    </SelectItem>
                  ))}
                </SelectPopup>
              </Select>
              <GroupSeparator />
              <Input
                {...controlProps}
                value={phoneValue}
                className="w-full min-w-0"
                onChange={(event) => {
                  const next = event.target.value
                  change(
                    next ? `${callingCode}${callingCode ? " " : ""}${next}` : ""
                  )
                }}
              />
            </Group>
          ) : isPassword || isSearch || isUrl ? (
            <InputGroup>
              <InputGroupInput
                {...controlProps}
                type={isUrl ? "text" : controlProps.type}
                value={isUrl ? urlValue : value}
                onChange={(event) => {
                  const next = event.target.value
                  if (isUrl) {
                    change(
                      next && !/^[a-z][a-z0-9+.-]*:\/\//i.test(next)
                        ? `https://${next}`
                        : next
                    )
                  } else {
                    change(event.currentTarget.value)
                  }
                }}
              />
              {isUrl && hasHttpsPrefix ? (
                <InputGroupAddon className="border-e pe-2">
                  <InputGroupText>{"https://"}</InputGroupText>
                </InputGroupAddon>
              ) : null}
              {isAvatarUrl && imageStatus !== "idle" ? (
                <InputGroupAddon align="inline-end">
                  <span
                    role="status"
                    aria-label={
                      imageStatus === "checking"
                        ? t("checkingImageURL")
                        : imageStatus === "valid"
                          ? t("imageURLVerified")
                          : t("imageURLCouldNotBeLoaded")
                    }
                  >
                    {imageStatus === "checking" ? (
                      <LoaderCircleIcon className="size-4 animate-spin" />
                    ) : imageStatus === "valid" ? (
                      <CheckCircle2Icon className="size-4 text-success" />
                    ) : (
                      <XCircleIcon className="size-4 text-destructive" />
                    )}
                  </span>
                </InputGroupAddon>
              ) : null}
              {isSearch ? (
                <InputGroupAddon>
                  <SearchIcon aria-hidden="true" />
                </InputGroupAddon>
              ) : null}
              {isPassword ? (
                <InputGroupAddon align="inline-end">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={inactive}
                            aria-label={
                              visible ? t("hidePassword") : t("showPassword")
                            }
                            onClick={() => setVisible((current) => !current)}
                          />
                        }
                      >
                        {visible ? <EyeOffIcon /> : <EyeIcon />}
                      </TooltipTrigger>
                      <TooltipPopup>
                        {visible ? t("hidePassword") : t("showPassword")}
                      </TooltipPopup>
                    </Tooltip>
                  </TooltipProvider>
                </InputGroupAddon>
              ) : isSearch && value && !readOnly ? (
                <InputGroupAddon align="inline-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={inactive}
                    aria-label={t("clearSearch")}
                    onClick={() => {
                      change("")
                      rootRef.current?.focus()
                    }}
                  >
                    <XIcon aria-hidden="true" />
                  </Button>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          ) : showAsyncStatus ? (
            <InputGroup>
              <InputGroupInput {...controlProps} />
              <InputGroupAddon align="inline-end">
                {renderAsyncStatusIcon(asyncStatus)}
              </InputGroupAddon>
            </InputGroup>
          ) : (
            <Input {...controlProps} className="w-full" />
          )}
          {isPassword && showStrength ? (
            <p
              id={`${id}-strength`}
              aria-live="polite"
              className="text-xs text-muted-foreground"
            >
              {strength}
            </p>
          ) : null}
        </>
      )}
    </FieldShell>
  )
}

export const advancedTextPlugin = defineFieldPlugin<string, AdvancedTextProps>({
  id: "loftlancer-advanced-text",
  Component: AdvancedTextField,
  empty: "",
  validate: (value, { required }) =>
    required && !value ? requiredIssue : undefined,
})
