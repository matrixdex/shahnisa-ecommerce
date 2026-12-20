import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { saveOrderAddressWorkflow } from "../workflows/save-order-address"

/** Saves a signed-in customer's shipping address and phone from their order. */
export default async function orderPlacedSaveAddressHandler({
  event: { data },
  container,
}: SubscriberArgs<{ id: string }>) {
  try {
    await saveOrderAddressWorkflow(container).run({ input: { orderId: data.id } })
  } catch (err) {
    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    logger.error(`Could not save the address from order ${data.id}: ${(err as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: "order.placed",
}
