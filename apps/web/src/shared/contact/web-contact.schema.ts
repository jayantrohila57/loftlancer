import { z } from "zod"

export const webContactTopicValues = [
  "sales",
  "support",
  "billing",
  "privacy",
  "security",
  "press",
  "other",
] as const

export type WebContactTopic = (typeof webContactTopicValues)[number]

export type WebContactValidationMessages = {
  readonly nameLength: string
  readonly emailInvalid: string
  readonly messageLength: string
  readonly consentRequired: string
  readonly topicInvalid: string
}

const defaultValidationMessages: WebContactValidationMessages = {
  nameLength: "Enter a name between 2 and 120 characters.",
  emailInvalid: "Enter a valid email address (up to 254 characters).",
  messageLength: "Enter a message between 20 and 5,000 characters.",
  consentRequired:
    "Please confirm that we may process your message to respond.",
  topicInvalid: "Select a valid topic.",
}

export function createWebContactFormSchema(
  messages: WebContactValidationMessages = defaultValidationMessages
) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(2, messages.nameLength)
      .max(120, messages.nameLength),
    email: z
      .string()
      .trim()
      .email(messages.emailInvalid)
      .max(254, messages.emailInvalid),
    topic: z.enum(webContactTopicValues, { error: messages.topicInvalid }),
    message: z
      .string()
      .trim()
      .min(20, messages.messageLength)
      .max(5000, messages.messageLength),
    consent: z.boolean().refine((value) => value === true, {
      message: messages.consentRequired,
    }),
    companyWebsite: z.string().max(0).optional(),
  })
}

export const webContactFormSchema = createWebContactFormSchema()

export type WebContactFormValues = z.infer<typeof webContactFormSchema>
