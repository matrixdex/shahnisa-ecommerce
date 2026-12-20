import GmailNotificationProviderService from "../service"
import { buildOrderEmailData } from "../order-email-data"

const logger = { warn: jest.fn(), info: jest.fn(), error: jest.fn() } as any
const options = {
  user: "ateliershahnisa@gmail.com",
  clientId: "client-id",
  clientSecret: "client-secret",
  refreshToken: "refresh-token",
  fromName: "Shahnisa",
}
const data = buildOrderEmailData(
  {
    display_id: 7,
    created_at: "2026-12-20T10:00:00Z",
    currency_code: "inr",
    item_subtotal: 9000,
    shipping_subtotal: 99,
    tax_total: 454.95,
    discount_total: 0,
    total: 9553.95,
    items: [{ product_title: "Sunhera", variant_title: "Gold", quantity: 1, unit_price: 9000, subtotal: 9000 }],
    shipping_address: { first_name: "Asha", last_name: "Rao", address_1: "12 Hazratganj", city: "Lucknow", province: "UP", postal_code: "226001", country_code: "in" },
  },
  { siteUrl: "https://www.shahnisa.com", supportEmail: "help@shahnisa.com" }
)
const json = (status: number, body: unknown) =>
  ({ ok: status >= 200 && status < 300, status, json: async () => body }) as any

describe("Gmail API email provider", () => {
  const realFetch = global.fetch
  afterEach(() => {
    global.fetch = realFetch
  })

  it("gets an access token, then sends the order email through the Gmail API", async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValueOnce(json(200, { access_token: "access-1", expires_in: 3600 }))
      .mockResolvedValueOnce(json(200, { id: "msg-1" }))
      .mockResolvedValueOnce(json(200, { id: "msg-2" }))
    global.fetch = fetchMock as any

    const service = new GmailNotificationProviderService({ logger }, options)
    const result = await service.send({ to: "asha@example.com", channel: "email", template: "order-placed", data: data as any })
    expect(result).toEqual({ id: "msg-1" })

    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0]
    expect(tokenUrl).toBe("https://oauth2.googleapis.com/token")
    expect(String(tokenInit.body)).toContain("grant_type=refresh_token")
    expect(String(tokenInit.body)).toContain("refresh_token=refresh-token")

    const [sendUrl, sendInit] = fetchMock.mock.calls[1]
    expect(sendUrl).toBe("https://gmail.googleapis.com/gmail/v1/users/me/messages/send")
    expect(sendInit.headers.Authorization).toBe("Bearer access-1")
    const mime = Buffer.from(JSON.parse(sendInit.body).raw, "base64url").toString("utf8")
    expect(mime).toMatch(/^From: Shahnisa <ateliershahnisa@gmail\.com>/m)
    expect(mime).toMatch(/^To: asha@example\.com/m)
    expect(mime).toMatch(/^Subject: Your Shahnisa order SH000007 is confirmed/m)
    expect(mime).toContain("text/html")

    // A second email reuses the cached access token
    await service.send({ to: "b@example.com", channel: "email", template: "order-placed", data: data as any })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it("explains what to do when Google revoked the refresh token", async () => {
    global.fetch = jest.fn().mockResolvedValueOnce(json(400, { error: "invalid_grant" })) as any
    const service = new GmailNotificationProviderService({ logger }, options)
    await expect(
      service.send({ to: "asha@example.com", channel: "email", template: "order-placed", data: data as any })
    ).rejects.toThrow("Create a new GMAIL_REFRESH_TOKEN")
  })

  it("is off, with a warning, when nothing is configured", async () => {
    const service = new GmailNotificationProviderService({ logger }, { user: "ateliershahnisa@gmail.com" })
    expect(logger.warn).toHaveBeenCalled()
    await expect(
      service.send({ to: "asha@example.com", channel: "email", template: "order-placed", data: data as any })
    ).rejects.toThrow("Email is not configured")
  })
})
