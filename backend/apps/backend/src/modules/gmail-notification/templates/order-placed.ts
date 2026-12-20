/* The "order placed" email: HTML (inline styles, table layout, which is what
   email clients render reliably) plus a plain-text version. */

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

const C = {
  night: "#121813",
  ground: "#f4efe5",
  card: "#fffdf9",
  ink: "#1e241f",
  soft: "#4a524b",
  muted: "#7a8079",
  gold: "#a9803f",
  line: "#e4dfd2",
}
const SERIF = "Georgia, 'Times New Roman', serif"
const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif"

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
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
  const firstName = (data.customerName || "").trim().split(/\s+/)[0]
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

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:${C.ground};">
<div style="display:none;max-height:0;overflow:hidden;">Thank you for your order. We will send it within 2 to 4 business days.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ground};">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr>
          <td align="center" style="background:${C.night};padding:28px 24px;border-radius:8px 8px 0 0;">
            <a href="${escapeHtml(data.siteUrl)}" style="font-family:${SERIF};font-size:30px;letter-spacing:2px;color:#efeae0;text-decoration:none;">Shahnisa</a>
          </td>
        </tr>
        <tr>
          <td style="background:${C.card};padding:32px 28px;border-radius:0 0 8px 8px;">
            <p style="margin:0 0 6px;font-family:${SANS};font-size:13px;letter-spacing:2px;text-transform:uppercase;color:${C.gold};">Order confirmed</p>
            <h1 style="margin:0 0 16px;font-family:${SERIF};font-weight:normal;font-size:28px;line-height:1.2;color:${C.ink};">Thank you${firstName ? `, ${escapeHtml(firstName)}` : ""}</h1>
            <p style="margin:0 0 24px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.soft};">
              We received your order and your payment. Our artisans embroider each piece by hand. We usually send orders within 2 to 4 business days, and we will tell you when your order is on its way.
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px;">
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
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;">
              <tr>
                <td style="background:${C.gold};border-radius:4px;">
                  <a href="${escapeHtml(data.siteUrl)}/account.html" style="display:inline-block;padding:12px 22px;font-family:${SANS};font-size:13px;letter-spacing:1.5px;text-transform:uppercase;color:${C.night};text-decoration:none;font-weight:bold;">View your orders</a>
                </td>
              </tr>
            </table>
            <p style="margin:28px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">
              Questions about your order? Email us at <a href="mailto:${escapeHtml(data.supportEmail)}" style="color:${C.gold};">${escapeHtml(data.supportEmail)}</a>.
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:18px 12px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.muted};">
            Shahnisa, hand-embroidered chikankari from Lucknow.<br>
            <a href="${escapeHtml(data.siteUrl)}" style="color:${C.muted};">${escapeHtml(data.siteUrl.replace(/^https?:\/\//, ""))}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`

  const text = [
    `Thank you${firstName ? `, ${firstName}` : ""}. Your Shahnisa order ${data.orderNumber} is confirmed.`,
    "",
    "We received your order and your payment. We usually send orders within 2 to 4 business days.",
    "",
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
