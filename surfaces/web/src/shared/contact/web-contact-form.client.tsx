"use client"

import { LoftlancerForm } from "@features/form/composition"
import { Button } from "@packages/ui/components/button"
import { useState } from "react"
import { useFormContext } from "react-hook-form"
import type { WebContactActionState } from "@/shared/contact/web-contact.action"
import { submitWebContactForm } from "@/shared/contact/web-contact.action"
import type { WebContactFormValues } from "@/shared/contact/web-contact.schema"
import {
  createWebContactFormSchema,
  webContactTopicValues,
} from "@/shared/contact/web-contact.schema"
import type { WebContactFormLabels } from "@/shared/contact/web-contact-form-labels"

export interface WebContactFormProps {
  readonly labels: WebContactFormLabels
}

function errorMessage(
  state: WebContactActionState,
  labels: WebContactFormLabels
): string | null {
  if (state.status !== "error") {
    return null
  }
  if (state.code === "validation") {
    return labels.error.validation
  }
  if (state.code === "rateLimited") {
    return labels.error.rateLimited
  }
  return labels.error.sendFailed
}

const webContactActionInitialState: WebContactActionState = { status: "idle" }

async function submitContactViaApi(
  values: WebContactFormValues
): Promise<WebContactActionState> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        companyWebsite: values.companyWebsite ?? "",
      }),
    })
    const result: unknown = await response.json()
    if (typeof result !== "object" || !result || !("status" in result)) {
      return { status: "error", code: "sendFailed" }
    }
    if (response.ok && result.status === "success") return { status: "success" }
    if (
      result.status === "error" &&
      "code" in result &&
      typeof result.code === "string"
    ) {
      return { status: "error", code: result.code }
    }
    return { status: "error", code: "sendFailed" }
  } catch {
    return { status: "error", code: "sendFailed" }
  }
}

class ContactSubmissionError extends Error {}

function ContactHoneypot() {
  const { register } = useFormContext<WebContactFormValues>()
  return (
    <input
      {...register("companyWebsite")}
      aria-hidden
      autoComplete="off"
      className="hidden"
      tabIndex={-1}
      type="text"
    />
  )
}

function ContactSubmit({ label }: { readonly label: string }) {
  const { formState } = useFormContext<WebContactFormValues>()
  return (
    <Button loading={formState.isSubmitting} type="submit">
      {label}
    </Button>
  )
}

export function WebContactForm({ labels }: WebContactFormProps) {
  const [state, setState] = useState<WebContactActionState>(
    webContactActionInitialState
  )

  const topicOptions = webContactTopicValues.map((value) => ({
    value,
    label: labels.topicOptions[value],
  }))

  return (
    <LoftlancerForm<WebContactFormValues>
      defaultValues={{
        name: "",
        email: "",
        topic: "support",
        message: "",
        consent: false,
        companyWebsite: "",
      }}
      onSubmit={async (values) => {
        const formData = new FormData()
        formData.set("name", values.name)
        formData.set("email", values.email)
        formData.set("topic", values.topic)
        formData.set("message", values.message)
        if (values.consent) {
          formData.set("consent", "on")
        }
        formData.set("companyWebsite", values.companyWebsite ?? "")
        setState(webContactActionInitialState)
        const result =
          process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true"
            ? await submitContactViaApi(values)
            : await submitWebContactForm(state, formData)
        setState(result)
        const message = errorMessage(result, labels)
        if (message) throw new ContactSubmissionError(message)
      }}
      fallbackError={labels.error.sendFailed}
      mapServerError={(error) => ({
        form:
          error instanceof ContactSubmissionError
            ? error.message
            : labels.error.sendFailed,
      })}
      schema={createWebContactFormSchema(labels.fieldErrors)}
      variant="embedded"
    >
      {state.status === "success" ? (
        <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-foreground">
          {labels.success}
        </p>
      ) : null}
      <ContactHoneypot />
      <LoftlancerForm.Field
        label={labels.name}
        name="name"
        required
        type="text"
      />
      <LoftlancerForm.Field
        label={labels.email}
        name="email"
        required
        type="email"
      />
      <LoftlancerForm.Field
        label={labels.topic}
        name="topic"
        options={topicOptions}
        required
        type="select"
      />
      <LoftlancerForm.Field
        label={labels.message}
        name="message"
        required
        type="textarea"
      />
      <LoftlancerForm.Field
        label={labels.consent}
        name="consent"
        required
        type="checkbox"
      />
      <LoftlancerForm.Actions>
        <ContactSubmit label={labels.submit} />
      </LoftlancerForm.Actions>
    </LoftlancerForm>
  )
}
