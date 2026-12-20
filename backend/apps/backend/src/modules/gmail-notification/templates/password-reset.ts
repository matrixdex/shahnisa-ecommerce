/* The "reset your password" email (see ./layout). */
import { button, C, emailLayout, escapeHtml, paragraph, SANS } from "./layout"

export type PasswordResetEmailData = {
  resetUrl: string
  siteUrl: string
  supportEmail: string
}

export function renderPasswordResetEmail(data: PasswordResetEmailData) {
  const subject = "Reset your Shahnisa password"
  const intro = [
    "We received a request to reset the password for your Shahnisa account. Choose a new password with the button below.",
    "The link works once and for 15 minutes.",
  ]
  const html = emailLayout({
    title: subject,
    preheader: "Choose a new password for your Shahnisa account.",
    heading: "Reset your password",
    siteUrl: data.siteUrl,
    bodyHtml: `
            ${intro.map(paragraph).join("\n            ")}
            ${button("Choose a new password", data.resetUrl)}
            <p style="margin:28px 0 0;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.muted};">
              Did not ask for this? You can ignore this email. Your password does not change.
              Questions? Email us at <a href="mailto:${escapeHtml(data.supportEmail)}" style="color:${C.gold};">${escapeHtml(data.supportEmail)}</a>.
            </p>`,
  })
  const text = [
    "Reset your Shahnisa password",
    "",
    ...intro,
    "",
    `Choose a new password: ${data.resetUrl}`,
    "",
    "Did not ask for this? You can ignore this email. Your password does not change.",
    `Questions? Email ${data.supportEmail}`,
  ].join("\n")
  return { subject, html, text }
}
