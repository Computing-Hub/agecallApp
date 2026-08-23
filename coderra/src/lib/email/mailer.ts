import 'server-only'

/**
 * Mail abstraction. Phase 1 logs instead of sending, so the MVP has no external
 * dependency and no risk of emailing a real family from a demo.
 */
export type Message = {
  to: string
  subject: string
  /** Plain text only. No HTML email templating in the MVP, and none needed. */
  body: string
}

export interface Mailer {
  readonly id: string
  send(message: Message): Promise<void>
}

export const consoleMailer: Mailer = {
  id: 'console',
  async send(message) {
    console.info(
      `[mail:console] to=${message.to} subject=${JSON.stringify(message.subject)}\n${message.body}`,
    )
  },
}
