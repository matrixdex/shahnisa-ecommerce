import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { CreateCustomerAddressDTO } from "@medusajs/framework/types"

export type FindAddressToSaveInput = { orderId: string }

export type FindAddressToSaveOutput = {
  customerId: string | null
  /** The order's shipping address, when the customer has not saved it yet */
  address: CreateCustomerAddressDTO | null
  /** Set as the customer's phone when they have none yet */
  phone: string | null
}

const NOTHING_TO_SAVE: FindAddressToSaveOutput = { customerId: null, address: null, phone: null }

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase()

/**
 * Looks at a placed order: for a registered customer, returns the shipping
 * address to add to their account (unless an address with the same street and
 * PIN code is already saved) and the phone to save (if they have none).
 * Guest orders return nothing.
 */
export const findAddressToSaveStep = createStep(
  "find-address-to-save",
  async ({ orderId }: FindAddressToSaveInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const { data: orders } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "shipping_address.*"],
      filters: { id: orderId },
    })
    const order = orders[0]
    const a = order?.shipping_address
    if (!order?.customer_id || !a?.address_1) return new StepResponse<FindAddressToSaveOutput>({ ...NOTHING_TO_SAVE })

    const { data: customers } = await query.graph({
      entity: "customer",
      fields: ["id", "has_account", "phone", "addresses.address_1", "addresses.postal_code"],
      filters: { id: order.customer_id },
    })
    const customer = customers[0]
    if (!customer?.has_account) return new StepResponse<FindAddressToSaveOutput>({ ...NOTHING_TO_SAVE })

    const saved = (customer.addresses ?? []).some(
      (s) => s && norm(s.address_1) === norm(a.address_1) && norm(s.postal_code) === norm(a.postal_code)
    )
    const isFirst = (customer.addresses ?? []).length === 0

    return new StepResponse<FindAddressToSaveOutput>({
      customerId: customer.id,
      address: saved
        ? null
        : {
            customer_id: customer.id,
            first_name: a.first_name ?? "",
            last_name: a.last_name ?? "",
            address_1: a.address_1 as string,
            address_2: a.address_2 ?? "",
            city: a.city ?? "",
            province: a.province ?? "",
            postal_code: a.postal_code ?? "",
            country_code: a.country_code ?? "in",
            phone: a.phone ?? "",
            is_default_shipping: isFirst,
            is_default_billing: isFirst,
          },
      phone: !customer.phone && a.phone ? a.phone : null,
    })
  }
)
