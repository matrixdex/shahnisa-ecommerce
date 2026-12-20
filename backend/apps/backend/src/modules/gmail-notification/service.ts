import { AbstractNotificationProviderService, MedusaError } from "@medusajs/framework/utils"
import type {
  Logger,
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import nodemailer, { type Transporter } from "nodemailer"
import MailComposer from "nodemailer/lib/mail-composer"
import type Mail from "nodemailer/lib/mailer"
import { renderOrderPlacedEmail, type OrderEmailData } from "./templates/order-placed"
import { renderPasswordResetEmail, type PasswordResetEmailData } from "./templates/password-reset"

export type GmailNotificationOptions = {
  /** The Gmail address that sends the emails, e.g. ateliershahnisa@gmail.com */
  user?: string
  /** Gmail API (preferred): the Google Cloud OAuth client and a refresh token
      created once for `user` with the gmail.send permission */
  clientId?: string
  clientSecret?: string
  refreshToken?: string
  /** SMTP fallback: a Google app password for `user` */
  appPassword?: string
  host?: string
  port?: number
  /** Name shown as the sender, e.g. "Shahnisa" */
  fromName?: string
  /** Optional Reply-To address */
  replyTo?: string
}

type RenderedEmail = { subject: string; html?: string; text?: string }

const TOKEN_URL = "https://oauth2.googleapis.com/token"
const SEND_URL = "https://gmail.googleapis.com/gmail/v1/users/me/messages/send"

class GmailNotificationProviderService extends AbstractNotificationProviderService {
  static identifier = "gmail"

  protected logger_: Logger
  protected options_: GmailNotificationOptions
  protected mode_: "api" | "smtp" | "off" = "off"
  protected transporter_: Transporter | null = null
  protected accessToken_: { token: string; expiresAt: number } | null = null

  constructor({ logger }: { logger: Logger }, options: GmailNotificationOptions) {
    super()
    this.logger_ = logger
    this.options_ = options
    const { user, clientId, clientSecret, refreshToken, appPassword } = options
    if (user && clientId && clientSecret && refreshToken) {
      this.mode_ = "api"
    } else if (user && appPassword) {
      const port = options.port ?? 465
      this.transporter_ = nodemailer.createTransport({
        host: options.host ?? "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user, pass: appPassword },
      })
      this.mode_ = "smtp"
    } else {
      // Not fatal: the store keeps working, it just sends no emails yet.
      this.logger_.warn(
        "Order emails are off: set GMAIL_USER and GMAIL_REFRESH_TOKEN (with GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) to send them."
      )
    }
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    if (this.mode_ === "off") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Email is not configured: set GMAIL_USER and GMAIL_REFRESH_TOKEN."
      )
    }
    const email = this.render_(notification)
    const mail: Mail.Options = {
      from: { name: this.options_.fromName ?? "Shahnisa", address: this.options_.user as string },
      to: notification.to,
      replyTo: this.options_.replyTo || undefined,
      subject: email.subject,
      html: email.html,
      text: email.text,
    }
    if (this.mode_ === "api") return this.sendWithGmailApi_(mail)
    const info = await (this.transporter_ as Transporter).sendMail(mail)
    return { id: info.messageId }
  }

  /** Sends through the Gmail API over HTTPS (no SMTP ports needed). */
  protected async sendWithGmailApi_(mail: Mail.Options): Promise<ProviderSendNotificationResultsDTO> {
    const message = await new MailComposer(mail).compile().build()
    const raw = message.toString("base64url")
    const token = await this.getAccessToken_()
    const res = await fetch(SEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw }),
    })
    const body = (await res.json().catch(() => ({}))) as { id?: string; error?: { message?: string } }
    if (!res.ok) {
      if (res.status === 401) this.accessToken_ = null
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Gmail could not send the email: ${body.error?.message ?? res.status}`
      )
    }
    return { id: body.id }
  }

  /** Swaps the long-lived refresh token for a short-lived access token (cached). */
  protected async getAccessToken_(): Promise<string> {
    if (this.accessToken_ && Date.now() < this.accessToken_.expiresAt) {
      return this.accessToken_.token
    }
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.options_.clientId as string,
        client_secret: this.options_.clientSecret as string,
        refresh_token: this.options_.refreshToken as string,
        grant_type: "refresh_token",
      }),
    })
    const body = (await res.json().catch(() => ({}))) as {
      access_token?: string
      expires_in?: number
      error?: string
      error_description?: string
    }
    if (!res.ok || !body.access_token) {
      if (body.error === "invalid_grant") {
        throw new MedusaError(
          MedusaError.Types.NOT_ALLOWED,
          "Gmail access has expired or was removed. Create a new GMAIL_REFRESH_TOKEN (see .env.template)."
        )
      }
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Could not get a Gmail access token: ${body.error_description ?? body.error ?? res.status}`
      )
    }
    this.accessToken_ = {
      token: body.access_token,
      expiresAt: Date.now() + (Number(body.expires_in ?? 3600) - 60) * 1000,
    }
    return body.access_token
  }

  protected render_(notification: ProviderSendNotificationDTO): RenderedEmail {
    if (notification.template === "order-placed") {
      return renderOrderPlacedEmail(notification.data as unknown as OrderEmailData)
    }
    if (notification.template === "password-reset") {
      return renderPasswordResetEmail(notification.data as unknown as PasswordResetEmailData)
    }
    const content = notification.content
    if (content && (content.html || content.text)) {
      return {
        subject: content.subject ?? "Shahnisa",
        html: content.html ?? undefined,
        text: content.text ?? undefined,
      }
    }
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `Unknown email template: ${notification.template}`
    )
  }
}

export default GmailNotificationProviderService
