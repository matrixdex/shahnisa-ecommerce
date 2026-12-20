import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildOrderEmailData } from "../modules/gmail-notification/order-email-data"

const SITE_URL = process.env.STOREFRONT_URL || "https://www.shahnisa.com"
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "help@shahnisa.com"

/** Sends the customer an order confirmation email when an order is placed. */
export default async function orderPlacedHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notificationModule = container.resolve(Modules.NOTIFICATION)

  try {
    const { data: orders } = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "created_at",
        "currency_code",
        "total",
        "subtotal",
        "item_subtotal",
        "shipping_total",
        "shipping_subtotal",
        "tax_total",
        "discount_total",
        "items.*",
        "shipping_address.*",
      ],
      filters: { id: data.id },
    })
    const order = orders[0]
    if (!order?.email) {
      logger.warn(`Order ${data.id} has no email address, so no confirmation email was sent.`)
      return
    }

    await notificationModule.createNotifications({
      to: order.email,
      channel: "email",
      template: "order-placed",
      data: buildOrderEmailData(order, { siteUrl: SITE_URL, supportEmail: SUPPORT_EMAIL }),
      trigger_type: "order.placed",
      resource_id: order.id,
      resource_type: "order",
      idempotency_key: `order-placed-email-${order.id}`,
    })
  } catch (err) {
    // An email problem must never affect the order itself.
    logger.error(`Could not send the order confirmation email for ${data.id}: ${(err as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
