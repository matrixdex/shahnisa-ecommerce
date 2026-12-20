import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createCustomerAddressesWorkflow, updateCustomersWorkflow } from "@medusajs/medusa/core-flows"
import { findAddressToSaveStep } from "./steps/find-address-to-save"

export type SaveOrderAddressInput = { orderId: string }

/**
 * After an order is placed, saves its shipping address (and phone) to the
 * signed-in customer's account, so the next checkout is filled in.
 */
export const saveOrderAddressWorkflow = createWorkflow(
  "save-order-address",
  (input: SaveOrderAddressInput) => {
    const found = findAddressToSaveStep({ orderId: input.orderId })

    when("save-new-address", { found }, ({ found }) => !!found.address).then(() => {
      const addresses = transform({ found }, ({ found }) => ({ addresses: found.address ? [found.address] : [] }))
      createCustomerAddressesWorkflow.runAsStep({ input: addresses })
    })

    when("save-phone", { found }, ({ found }) => !!found.phone && !!found.customerId).then(() => {
      const update = transform({ found }, ({ found }) => ({
        selector: { id: found.customerId as string },
        update: { phone: found.phone as string },
      }))
      updateCustomersWorkflow.runAsStep({ input: update })
    })

    const result = transform({ found }, ({ found }) => ({
      address_saved: !!found.address,
      phone_saved: !!found.phone,
    }))
    return new WorkflowResponse(result)
  }
)
