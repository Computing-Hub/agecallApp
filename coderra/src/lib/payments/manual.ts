import 'server-only'
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from './provider'

/**
 * Invoice / bank transfer. The default, and deliberately so: it works from Jersey on
 * day one with no merchant account, and it is how a small tuition business actually
 * takes money before it has volume.
 */
export const manualProvider: PaymentProvider = {
  id: 'manual',
  label: 'Invoice or bank transfer',

  supportsCountry() {
    return true
  },

  async createCheckout(request: CheckoutRequest): Promise<CheckoutResult> {
    if (request.money.amountMinor === 0) return { kind: 'free' }

    return {
      kind: 'invoice',
      reference: `INV-${request.bookingId.slice(-6).toUpperCase()}`,
      instructions:
        'We will email an invoice with bank transfer details. Nothing is charged now, ' +
        'and the session is held for you in the meantime.',
    }
  },
}
