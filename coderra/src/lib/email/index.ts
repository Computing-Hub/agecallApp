import 'server-only'
import { consoleMailer, type Mailer } from './mailer'

/**
 * Only the console mailer exists in Phase 1. An SMTP adapter slots in here without
 * any caller changing, because callers depend on the `Mailer` interface.
 */
export function getMailer(): Mailer {
  return consoleMailer
}

export type { Mailer, Message } from './mailer'
