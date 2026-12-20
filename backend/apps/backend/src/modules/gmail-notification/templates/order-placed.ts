/* The "order placed" email: HTML (see ./layout) plus a plain-text version. */

import { button, C, emailLayout, escapeHtml, paragraph, SANS, SERIF } from "./layout"

export { escapeHtml }

const INTRO = [
  "We received your order. Our artisans embroider each piece by hand so orders are shipped when ready, within 2-4 days for ready pieces and significantly longer for pieces in the atelier.",
  "We will be in touch over email and phone (if provided) with further details.",
]

export type OrderEmailItem = {
  title: string
  variant?: string | null
  quantity: number
  unitPrice: number
  total: number
  thumbnail?: string | null
}

export type OrderEmailAddress = {
  name: string
  lines: string[]
  phone?: string | null
}

export type OrderEmailData = {
  orderNumber: string
  placedAt: string
  customerName: string
  currencyCode: string
  items: OrderEmailItem[]
  subtotal: number
  shipping: number
  discount: number
  tax: number
  total: number
  shippingAddress: OrderEmailAddress | null
  siteUrl: string
  supportEmail: string
}

export function formatMoney(amount: number, currencyCode: string): string {
  const code = (currencyCode || "inr").toUpperCase()
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount || 0)
  } catch {
    return `${code} ${(amount || 0).toFixed(2)}`
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
}

export function renderOrderPlacedEmail(data: OrderEmailData) {
  const m = (n: number) => formatMoney(n, data.currencyCode)
  const subject = `Your Shahnisa order ${data.orderNumber} is confirmed`

  const itemRows = data.items
    .map(
      (item) => `
        <tr>
          <td width="64" style="padding:14px 0;border-bottom:1px solid ${C.line};vertical-align:top;">
            ${
              item.thumbnail
                ? `<img src="${escapeHtml(item.thumbnail)}" width="56" height="72" alt="" style="display:block;width:56px;height:72px;object-fit:cover;border-radius:4px;border:0;">`
                : ""
            }
          </td>
          <td style="padding:14px 12px;border-bottom:1px solid ${C.line};vertical-align:top;font-family:${SANS};font-size:15px;line-height:1.5;color:${C.ink};">
            ${escapeHtml(item.title)}
            ${item.variant ? `<br><span style="color:${C.muted};font-size:13px;">${escapeHtml(item.variant)}</span>` : ""}
            <br><span style="color:${C.muted};font-size:13px;">Qty ${item.quantity}</span>
          </td>
          <td align="right" style="padding:14px 0;border-bottom:1px solid ${C.line};vertical-align:top;font-family:${SANS};font-size:15px;color:${C.ink};white-space:nowrap;">
            ${m(item.total)}
          </td>
        </tr>`
    )
    .join("")

  const totalRow = (label: string, value: string, strong = false) => `
        <tr>
          <td style="padding:5px 0;font-family:${SANS};font-size:${strong ? 16 : 14}px;color:${strong ? C.ink : C.soft};${strong ? "font-weight:bold;" : ""}">${label}</td>
          <td align="right" style="padding:5px 0;font-family:${SANS};font-size:${strong ? 16 : 14}px;color:${strong ? C.ink : C.soft};${strong ? "font-weight:bold;" : ""}white-space:nowrap;">${value}</td>
        </tr>`

  const address = data.shippingAddress
  const addressHtml = address
    ? [address.name, ...address.lines, address.phone ? `Phone: ${address.phone}` : ""]
        .filter(Boolean)
        .map(escapeHtml)
        .join("<br>")
    : ""

  const html = emailLayout({
    title: subject,
    preheader: `We received your order ${data.orderNumber}.`,
    heading: "Order confirmed",
    siteUrl: data.siteUrl,
    bodyHtml: `
            ${INTRO.map(paragraph).join("\n            ")}
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 8px;">
              <tr>
                <td style="font-family:${SANS};font-size:14px;color:${C.muted};">Order <strong style="color:${C.ink};">${escapeHtml(data.orderNumber)}</strong></td>
                <td align="right" style="font-family:${SANS};font-size:14px;color:${C.muted};">${escapeHtml(formatDate(data.placedAt))}</td>
              </tr>
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};">
              ${itemRows}
            </table>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:14px 0 0;">
              ${totalRow("Subtotal", m(data.subtotal))}
              ${data.discount ? totalRow("Discount", "&minus;" + m(data.discount)) : ""}
              ${totalRow("Shipping", data.shipping ? m(data.shipping) : "Free")}
              ${totalRow("Tax", m(data.tax))}
              <tr><td colspan="2" style="border-top:1px solid ${C.line};padding-top:6px;"></td></tr>
              ${totalRow("Total paid", m(data.total), true)}
            </table>
            ${
              addressHtml
                ? `<h2 style="margin:28px 0 8px;font-family:${SERIF};font-weight:normal;font-size:20px;color:${C.ink};">Shipping to</h2>
            <p style="margin:0;font-family:${SANS};font-size:14px;line-height:1.7;color:${C.soft};">${addressHtml}</p>`
                : ""
            }
            ${button("View your orders", `${data.siteUrl}/account.html`)}
            <p style="margin:28px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">
              Questions about your order? Email us at <a href="mailto:${escapeHtml(data.supportEmail)}" style="color:${C.gold};">${escapeHtml(data.supportEmail)}</a>.
            </p>`,
  })

  const text = [
    `Order confirmed: ${data.orderNumber}`,
    "",
    ...INTRO.flatMap((line) => [line, ""]),
    ...data.items.map(
      (i) => `- ${i.title}${i.variant ? ` (${i.variant})` : ""} x ${i.quantity}: ${m(i.total)}`
    ),
    "",
    `Subtotal: ${m(data.subtotal)}`,
    ...(data.discount ? [`Discount: -${m(data.discount)}`] : []),
    `Shipping: ${data.shipping ? m(data.shipping) : "Free"}`,
    `Tax: ${m(data.tax)}`,
    `Total paid: ${m(data.total)}`,
    ...(address
      ? ["", "Shipping to:", address.name, ...address.lines, ...(address.phone ? [`Phone: ${address.phone}`] : [])]
      : []),
    "",
    `Your orders: ${data.siteUrl}/account.html`,
    `Questions? Email ${data.supportEmail}`,
  ].join("\n")

  return { subject, html, text }
}
