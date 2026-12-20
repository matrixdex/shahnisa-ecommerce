import type { OrderEmailData } from "./templates/order-placed"

/** "us" -> "United States" (falls back to the upper-case code) */
export function countryName(code: string): string {
  const upper = code.toUpperCase()
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(upper) ?? upper
  } catch {
    return upper
  }
}

type AnyRecord = Record<string, any>

function num(value: unknown): number {
  if (value == null) return 0
  if (typeof value === "number") return value
  // Medusa can return BigNumber-like values: { value: "123.45" } or a numeric string
  const raw = typeof value === "object" && value !== null && "value" in value
    ? (value as { value: unknown }).value
    : value
  const n = Number(raw)
  return Number.isFinite(n) ? n : 0
}

/** Shahnisa order numbers, as shown on the website: SH + display id padded to 6 digits. */
export function formatOrderNumber(displayId: number | string | null | undefined): string {
  return "SH" + String(displayId ?? "").padStart(6, "0")
}

/** Turns an order from Query into the data the "order-placed" email template needs. */
export function buildOrderEmailData(
  order: AnyRecord,
  opts: { siteUrl: string; supportEmail: string }
): OrderEmailData {
  const a: AnyRecord | null = order.shipping_address ?? null
  const name = a ? [a.first_name, a.last_name].filter(Boolean).join(" ").trim() : ""
  const country = a?.country_code ? countryName(String(a.country_code)) : ""
  const cityLine = a ? [a.city, a.province, a.postal_code].filter(Boolean).join(", ") : ""

  return {
    orderNumber: formatOrderNumber(order.display_id),
    placedAt: order.created_at ? new Date(order.created_at).toISOString() : new Date().toISOString(),
    customerName: name,
    currencyCode: order.currency_code ?? "inr",
    items: [...(order.items ?? [])]
      .sort((x: AnyRecord, y: AnyRecord) => String(x.created_at ?? "").localeCompare(String(y.created_at ?? "")))
      .map((item: AnyRecord) => ({
      title: item.product_title || item.title,
      variant: item.variant_title && item.variant_title !== "Default variant" ? item.variant_title : null,
      quantity: num(item.quantity),
      unitPrice: num(item.unit_price),
      // Before tax, so the item lines add up to the subtotal (tax has its own line)
      total: num(item.subtotal) || num(item.unit_price) * num(item.quantity),
      thumbnail: item.thumbnail ?? null,
    })),
    subtotal: num(order.item_subtotal ?? order.subtotal),
    // Before tax too; shipping tax is included in the tax line
    shipping: num(order.shipping_subtotal ?? order.shipping_total),
    discount: num(order.discount_total),
    tax: num(order.tax_total),
    total: num(order.total),
    shippingAddress: a
      ? {
          name,
          lines: [a.address_1, a.address_2, cityLine, country].filter(Boolean),
          phone: a.phone || null,
        }
      : null,
    siteUrl: opts.siteUrl.replace(/\/$/, ""),
    supportEmail: opts.supportEmail,
  }
}
