"use server"

import type { WebContactActionState } from "./web-contact.service.server"
import { processWebContactForm } from "./web-contact.service.server"

export type { WebContactActionState } from "./web-contact.service.server"

/** Framework action adapter retained for non-HTTP form submissions. */
export async function submitWebContactForm(
  previous: WebContactActionState,
  formData: FormData
): Promise<WebContactActionState> {
  return processWebContactForm(previous, formData)
}
