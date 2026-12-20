import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { buildOrderEmailData } from "../../../modules/gmail-notification/order-email-data"
import { sendTestEmailWorkflow } from "../../../workflows/send-test-email"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Sample order amounts, in rupees (major units)
const SAMPLE_PRICE = 9000

/**
 * POST /admin/email-test  { "to": "someone@example.com" }
 * Admin only. Sends a sample order confirmation to check that order emails work.
 */
export const POST = async (req: MedusaRequest<{ to?: string }>, res: MedusaResponse) => {
  const to = String(req.body?.to ?? "").trim()
  if (!EMAIL_RE.test(to)) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Give a valid email address in \"to\".")
  }
  const data = buildOrderEmailData(
    {
      display_id: 0,
      created_at: new Date().toISOString(),
      currency_code: "inr",
      item_subtotal: SAMPLE_PRICE,
      shipping_subtotal: 99,
      tax_total: 454.95,
      discount_total: 0,
      total: 9553.95,
      items: [
        {
          product_title: "Sunhera (sample order)",
          variant_title: "Gold",
          quantity: 1,
          unit_price: SAMPLE_PRICE,
          subtotal: SAMPLE_PRICE,
          thumbnail: "https://img.shahnisa.com/sunhera-1-01M8J3AB5K1XJWYS2W56S70GV9.jpg",
        },
      ],
      shipping_address: {
        first_name: "Shahnisa",
        last_name: "",
        address_1: "This is a test email",
        city: "New Delhi",
        province: "Delhi",
        postal_code: "110001",
        country_code: "in",
      },
    },
    {
      siteUrl: process.env.STOREFRONT_URL || "https://www.shahnisa.com",
      supportEmail: process.env.SUPPORT_EMAIL || "help@shahnisa.com",
    }
  )
  const { result } = await sendTestEmailWorkflow(req.scope).run({
    input: { to, data: data as unknown as Record<string, unknown> },
  })
  const notification = result[0] as { id?: string; status?: string; external_id?: string | null } | undefined
  res.json({
    to,
    notification_id: notification?.id ?? null,
    status: notification?.status ?? null,
    message_id: notification?.external_id ?? null,
  })
}
