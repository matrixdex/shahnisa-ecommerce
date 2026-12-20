import { AbstractNotificationProviderService, MedusaError } from "@medusajs/framework/utils"
import type {
  Logger,
  ProviderSendNotificationDTO,
  ProviderSendNotificationResultsDTO,
} from "@medusajs/framework/types"
import nodemailer, { type Transporter } from "nodemailer"
import { renderOrderPlacedEmail, type OrderEmailData } from "./templates/order-placed"

export type GmailNotificationOptions = {
  /** The Gmail address that sends the emails, e.g. ateliershahnisa@gmail.com */
  user?: string
  /** A Google app password for that account (not the normal password) */
  appPassword?: string
  /** Name shown as the sender, e.g. "Shahnisa" */
  fromName?: string
  /** Optional Reply-To address */
  replyTo?: string
  host?: string
  port?: number
}

type RenderedEmail = { subject: string; html?: string; text?: string }

class GmailNotificationProviderService extends AbstractNotificationProviderService {
  static identifier = "gmail"

  protected logger_: Logger
  protected options_: GmailNotificationOptions
  protected transporter_: Transporter | null = null

  constructor({ logger }: { logger: Logger }, options: GmailNotificationOptions) {
    super()
    this.logger_ = logger
    this.options_ = options
    if (options.user && options.appPassword) {
      const port = options.port ?? 465
      this.transporter_ = nodemailer.createTransport({
        host: options.host ?? "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: { user: options.user, pass: options.appPassword },
      })
    } else {
      // Not fatal: the store keeps working, it just sends no emails yet.
      this.logger_.warn(
        "Order emails are off: set GMAIL_USER and GMAIL_APP_PASSWORD to send them."
      )
    }
  }

  async send(
    notification: ProviderSendNotificationDTO
  ): Promise<ProviderSendNotificationResultsDTO> {
    if (!this.transporter_ || !this.options_.user) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "Email is not configured: set GMAIL_USER and GMAIL_APP_PASSWORD."
      )
    }
    const email = this.render_(notification)
    const info = await this.transporter_.sendMail({
      from: { name: this.options_.fromName ?? "Shahnisa", address: this.options_.user },
      to: notification.to,
      replyTo: this.options_.replyTo || undefined,
      subject: email.subject,
      html: email.html,
      text: email.text,
    })
    return { id: info.messageId }
  }

  protected render_(notification: ProviderSendNotificationDTO): RenderedEmail {
    if (notification.template === "order-placed") {
      return renderOrderPlacedEmail(notification.data as unknown as OrderEmailData)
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
