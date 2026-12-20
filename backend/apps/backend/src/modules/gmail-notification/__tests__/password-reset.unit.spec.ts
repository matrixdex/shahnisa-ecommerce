import { renderPasswordResetEmail } from "../templates/password-reset"

describe("password reset email", () => {
  it("links to the reset page and escapes the link", () => {
    const email = renderPasswordResetEmail({
      resetUrl: "https://www.shahnisa.com/account.html?reset_token=abc&email=a%40b.com",
      siteUrl: "https://www.shahnisa.com",
      supportEmail: "help@shahnisa.com",
    })
    expect(email.subject).toBe("Reset your Shahnisa password")
    expect(email.html).toContain('href="https://www.shahnisa.com/account.html?reset_token=abc&amp;email=a%40b.com"')
    expect(email.html).toContain("15 minutes")
    expect(email.text).toContain("reset_token=abc")
  })
})
