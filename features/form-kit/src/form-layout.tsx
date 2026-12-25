"use client"

import { cn } from "@packages/ui/lib/utils"
import type { ComponentProps, ReactNode } from "react"
import { useId } from "react"

/** Semantic composition only. The caller owns the native form and its lifecycle. */
export function FormShell({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="form-shell"
      className={cn("flex min-w-0 flex-col gap-5", className)}
      {...props}
    />
  )
}

type Heading = "h2" | "h3" | "h4" | "h5" | "h6"

type HeaderProps = Omit<ComponentProps<"header">, "title"> & {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  heading?: Heading
}

export function FormHeader({
  title,
  description,
  actions,
  heading: Heading = "h2",
  children,
  className,
  ...props
}: HeaderProps) {
  return (
    <header
      data-slot="form-header"
      className={cn(
        "flex min-w-0 flex-wrap items-start justify-between gap-3",
        className
      )}
      {...props}
    >
      <div className="min-w-0 flex-1 space-y-1">
        <Heading className="text-base font-semibold">{title}</Heading>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
        {children}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </header>
  )
}

export function FormBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="form-body"
      className={cn("grid min-w-0 gap-5", className)}
      {...props}
    />
  )
}

type SectionProps = Omit<ComponentProps<"section">, "title"> & {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  heading?: Heading
}

export function FormSection({
  title,
  description,
  actions,
  heading: Heading = "h3",
  children,
  className,
  ...props
}: SectionProps) {
  const titleId = useId()
  const descriptionId = useId()
  return (
    <section
      {...props}
      data-slot="form-section"
      aria-labelledby={props["aria-labelledby"] ?? titleId}
      aria-describedby={
        props["aria-describedby"] ?? (description ? descriptionId : undefined)
      }
      className={cn("grid min-w-0 gap-3", className)}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Heading id={titleId} className="text-sm font-semibold">
            {title}
          </Heading>
          {description ? (
            <p id={descriptionId} className="text-xs text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="grid min-w-0 gap-3">{children}</div>
    </section>
  )
}

export function FormFooter({ className, ...props }: ComponentProps<"footer">) {
  return (
    <footer
      data-slot="form-footer"
      className={cn(
        "flex min-w-0 flex-wrap items-center justify-end gap-2",
        className
      )}
      {...props}
    />
  )
}
