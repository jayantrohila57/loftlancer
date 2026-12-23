import { createSuccess } from "@packages/orpc"
import { ORPCError } from "@packages/orpc/server"

import { requireBillingAutumnContext } from "../shared/billing.autumn-context"

export async function billingSetupPaymentService(input: {
  organizationId: string
  successUrl?: string
  cancelUrl?: string
  branding?: {
    displayName: string
    backgroundColor: string
    buttonColor: string
    fontFamily?: "inter"
    submitMessage?: string
  }
}) {
  const { client, customerId } = await requireBillingAutumnContext(input)

  const session = await client.billing.setupPayment({
    customerId,
    ...(input.successUrl ? { successUrl: input.successUrl } : {}),
    checkoutSessionParams: {
      ...(input.cancelUrl ? { cancel_url: input.cancelUrl } : {}),
      ...(input.branding
        ? {
            branding_settings: {
              display_name: input.branding.displayName,
              background_color: input.branding.backgroundColor,
              button_color: input.branding.buttonColor,
              border_style: "rounded",
              ...(input.branding.fontFamily
                ? { font_family: input.branding.fontFamily }
                : {}),
            },
          }
        : {}),
      ...(input.branding?.submitMessage
        ? { custom_text: { submit: { message: input.branding.submitMessage } } }
        : {}),
    },
  })
  const setupUrl = session.url
  if (!setupUrl) {
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Could not create a payment setup session.",
      data: { code: "billing.setup_payment_failed" },
    })
  }

  return createSuccess({ setupUrl }, "Payment setup session created.")
}
