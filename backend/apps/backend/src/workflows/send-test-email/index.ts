import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { sendNotificationsStep } from "@medusajs/medusa/core-flows"

export type SendTestEmailInput = { to: string; data: Record<string, unknown> }

/** Sends a sample order confirmation email, to check the email settings. */
export const sendTestEmailWorkflow = createWorkflow(
  "send-test-email",
  (input: SendTestEmailInput) => {
    const notifications = transform({ input }, ({ input }) => [
      {
        to: input.to,
        channel: "email",
        template: "order-placed",
        data: input.data,
        trigger_type: "test-email",
      },
    ])
    const sent = sendNotificationsStep(notifications)
    return new WorkflowResponse(sent)
  }
)
