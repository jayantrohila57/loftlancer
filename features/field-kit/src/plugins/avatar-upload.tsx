"use client"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@packages/ui/components/avatar"
import { Button } from "@packages/ui/components/button"
import { Camera, Trash2, Upload, UserRound } from "lucide-react"
import type { Ref } from "react"
import { useRef, useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"
import { defineFieldPlugin } from "./contract"
import { FilePickerInput } from "./file-uploader"

export type AvatarUploadPluginProps = FieldBaseProps &
  FieldValueProps<string> & {
    upload: (file: File) => Promise<string>
    afterUpload?: (url: string) => void | Promise<void>
    afterClear?: () => void | Promise<void>
    layout?: "inline" | "profile"
    ref?: Ref<HTMLButtonElement>
  }

const mimeTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"]
const maxBytes = 5 * 1024 * 1024

/** Loftlancer owns storage, authorization, and persistence; the plugin owns only field interaction. */
export function AvatarUploadField({
  value,
  defaultValue,
  onValueChange,
  upload,
  afterUpload,
  afterClear,
  layout = "inline",
  ref,
  ...field
}: AvatarUploadPluginProps) {
  const localized = useFieldKitLocalization({
    locale: field.locale,
    dir: field.dir,
  })
  const [local, setLocal] = useState(defaultValue ?? "")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const current = value ?? local
  const profile = layout === "profile"
  const inactive = Boolean(
    field.disabled || field.readOnly || field.loading || pending
  )
  function text(key: string, fallback: string) {
    return localized.t(`uploader.${key}`, fallback)
  }
  function change(next: string) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  async function mutate(file?: File) {
    if (busy.current || inactive) return
    busy.current = true
    setPending(true)
    setError(undefined)
    try {
      if (file) {
        if (!mimeTypes.includes(file.type)) {
          throw new Error(
            text("invalidType", "Choose a PNG, JPEG, WebP, or GIF image.")
          )
        }
        if (file.size > maxBytes) {
          throw new Error(
            text("tooLarge", "Choose an image smaller than 5 MB.")
          )
        }
        const url = await upload(file)
        if (!url)
          throw new Error(text("uploadFailed", "Could not upload image."))
        change(url)
        try {
          await afterUpload?.(url)
        } catch (reason) {
          change(current)
          throw reason
        }
      } else {
        change("")
        try {
          await afterClear?.()
        } catch (reason) {
          change(current)
          throw reason
        }
      }
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : text("uploadFailed", "Could not upload image.")
      )
    } finally {
      busy.current = false
      setPending(false)
    }
  }
  return (
    <FieldShell {...field} group error={field.error || error}>
      {(control) => (
        <>
          <div
            className={
              profile
                ? "flex flex-col gap-4 sm:flex-row sm:items-start"
                : "relative w-fit"
            }
          >
            <Avatar
              className={
                profile
                  ? "size-24 shrink-0 rounded-full border bg-muted"
                  : "size-20 rounded-lg border bg-muted"
              }
            >
              {current ? (
                <AvatarImage
                  src={current}
                  alt={text("avatarPreview", "Avatar preview")}
                  className="object-cover"
                />
              ) : null}
              <AvatarFallback
                className={profile ? "rounded-full" : "rounded-lg"}
              >
                {profile ? (
                  <UserRound
                    className="size-10 text-muted-foreground"
                    aria-hidden
                  />
                ) : (
                  <Camera className="size-5" aria-hidden />
                )}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                {...control}
                ref={ref}
                type="button"
                size="sm"
                loading={pending}
                disabled={inactive}
                aria-label={
                  current
                    ? text("changeImage", "Change image")
                    : text("uploadImage", "Upload image")
                }
                onBlur={field.onBlur}
                onClick={() => inputRef.current?.click()}
              >
                <Upload className="size-4" aria-hidden />
                {text("upload", "Upload")}
              </Button>
              {current ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  disabled={inactive}
                  aria-label={text(
                    "removeProfilePicture",
                    "Remove profile picture"
                  )}
                  onClick={() => void mutate()}
                >
                  <Trash2 className="size-4 text-destructive" aria-hidden />
                </Button>
              ) : null}
            </div>
          </div>
          <FilePickerInput
            ref={inputRef}
            accept={mimeTypes.join(",")}
            disabled={inactive}
            label={text("uploadImage", "Upload image")}
            onFiles={(files) => {
              if (files[0]) void mutate(files[0])
            }}
          />
          {pending ? (
            <p role="status" className="text-xs text-muted-foreground">
              {text("uploadingImage", "Uploading image")}
            </p>
          ) : null}
        </>
      )}
    </FieldShell>
  )
}

export const avatarUploadPlugin = defineFieldPlugin<
  string,
  AvatarUploadPluginProps
>({
  id: "loftlancer-avatar-upload",
  empty: "",
  Component: AvatarUploadField,
  validate: (value, { required }) =>
    required && !value
      ? { key: "uploader.required", fallback: "Choose an image." }
      : undefined,
})
