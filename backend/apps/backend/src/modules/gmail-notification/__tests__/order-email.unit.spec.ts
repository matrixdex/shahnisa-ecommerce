import { buildOrderEmailData, formatOrderNumber } from "../order-email-data"
import { escapeHtml, renderOrderPlacedEmail } from "../templates/order-placed"

const order = {
  id: "order_1",
  display_id: 42,
  email: "asha@example.com",
  created_at: "2026-12-20T10:00:00.000Z",
  currency_code: "inr",
  item_subtotal: 9000,
  shipping_total: { value: "103.95" },
  shipping_subtotal: { value: "99" },
  tax_total: "454.95",
  discount_total: 0,
  total: 9553.95,
  items: [
    {
      title: "Gold",
      product_title: "Sunhera",
      variant_title: "Gold",
      quantity: 1,
      unit_price: 9000,
      subtotal: 9000,
      total: 9450,
      thumbnail: "https://img.shahnisa.com/sunhera.jpg",
    },
  ],
  shipping_address: {
    first_name: "Asha",
    last_name: "<b>Rao</b>",
    address_1: "12 Hazratganj",
    address_2: "",
    city: "Lucknow",
    province: "Uttar Pradesh",
    postal_code: "226001",
    country_code: "in",
    phone: "9876543210",
  },
}

describe("order confirmation email", () => {
  it("formats order numbers like the website", () => {
    expect(formatOrderNumber(42)).toBe("SH000042")
  })

  it("uses pre-tax item and shipping amounts so the rows add up to the total", () => {
    const data = buildOrderEmailData(order, { siteUrl: "https://www.shahnisa.com", supportEmail: "x@y.z" })
    const sum = data.items.reduce((s, i) => s + i.total, 0)
    expect(sum).toBe(data.subtotal)
    expect(data.subtotal + data.shipping + data.tax - data.discount).toBeCloseTo(data.total, 2)
  })

  it("maps a Medusa order, including BigNumber-like and string amounts", () => {
    const data = buildOrderEmailData(order, {
      siteUrl: "https://www.shahnisa.com/",
      supportEmail: "help@shahnisa.com",
    })
    expect(data.orderNumber).toBe("SH000042")
    expect(data.shipping).toBe(99)
    expect(data.tax).toBe(454.95)
    expect(data.items[0]).toMatchObject({ title: "Sunhera", variant: "Gold", quantity: 1, total: 9000 })
    expect(data.shippingAddress?.lines).toEqual([
      "12 Hazratganj",
      "Lucknow, Uttar Pradesh, 226001",
      "India",
    ])
    expect(data.siteUrl).toBe("https://www.shahnisa.com")
  })

  it("renders subject, totals and escapes customer-entered text", () => {
    const data = buildOrderEmailData(order, {
      siteUrl: "https://www.shahnisa.com",
      supportEmail: "help@shahnisa.com",
    })
    const email = renderOrderPlacedEmail(data)
    expect(email.subject).toBe("Your Shahnisa order SH000042 is confirmed")
    expect(email.html).toContain("Sunhera")
    expect(email.html).toContain("9,553.95")
    expect(email.html).toContain("Asha &lt;b&gt;Rao&lt;/b&gt;")
    expect(email.html).not.toContain("<b>Rao</b>")
    expect(email.text).toContain("Total paid:")
    expect(email.text).toContain("help@shahnisa.com")
  })

  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;")
  })
})

describe("order email wording", () => {
  it("leads with Order confirmed and the atelier timing, with only the website below", () => {
    const email = renderOrderPlacedEmail(
      buildOrderEmailData(order, { siteUrl: "https://www.shahnisa.com", supportEmail: "help@shahnisa.com" })
    )
    expect(email.html).toContain("Order confirmed")
    expect(email.html).not.toContain("Thank you")
    expect(email.html).toContain("within 2-4 days for ready pieces and significantly longer for pieces in the atelier")
    expect(email.html).toContain("We will be in touch over email and phone (if provided) with further details.")
    expect(email.html).not.toContain("hand-embroidered chikankari from Lucknow")
    expect(email.text.startsWith("Order confirmed: SH000042")).toBe(true)
  })
})

describe("country names", () => {
  it("shows full country names in the address", () => {
    const data = buildOrderEmailData(
      { ...order, shipping_address: { ...order.shipping_address, country_code: "us", province: "", postal_code: "94105", city: "San Francisco" } },
      { siteUrl: "https://www.shahnisa.com", supportEmail: "help@shahnisa.com" }
    )
    expect(data.shippingAddress?.lines).toContain("United States")
  })
})
