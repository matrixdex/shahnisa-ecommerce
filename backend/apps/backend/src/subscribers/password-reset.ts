import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

const SITE_URL = (process.env.STOREFRONT_URL || "https://www.shahnisa.com").replace(/\/$/, "")
const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "help@shahnisa.com"

type PasswordResetEvent = { entity_id: string; actor_type: string; token: string }

/** Emails a customer the link to choose a new password ("Forgot password"). */
export default async function passwordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<PasswordResetEvent>) {
  // Admin users reset their password in the Medusa admin, not on the storefront
  if (data.actor_type !== "customer") return
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const notificationModule = container.resolve(Modules.NOTIFICATION)
  const resetUrl =
    `${SITE_URL}/account.html?reset_token=${encodeURIComponent(data.token)}` +
    `&email=${encodeURIComponent(data.entity_id)}`
  try {
    await notificationModule.createNotifications({
      to: data.entity_id,
      channel: "email",
      template: "password-reset",
      data: { resetUrl, siteUrl: SITE_URL, supportEmail: SUPPORT_EMAIL },
      trigger_type: "auth.password_reset",
    })
  } catch (err) {
    logger.error(`Could not send the password reset email: ${(err as Error).message}`)
  }
}

export const config: SubscriberConfig = {
  event: "auth.password_reset",
}
