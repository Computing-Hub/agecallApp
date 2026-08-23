/**
 * Pricing. Amounts are in minor units (pence) so nothing downstream has to do
 * floating-point money arithmetic, and the currency travels with the amount.
 */
export type PriceOption = {
  id: 'intro' | 'small-group' | 'one-to-one' | 'one-to-one-block'
  name: string
  amountMinor: number
  currency: 'GBP'
  unit: string
  durationMinutes: number
  description: string
  includes: readonly string[]
  highlight?: boolean
}

export const PRICES: readonly PriceOption[] = [
  {
    id: 'intro',
    name: 'Introductory session',
    amountMinor: 0,
    currency: 'GBP',
    unit: 'free',
    durationMinutes: 30,
    description:
      'A relaxed 30 minutes to meet the tutor, look at what your child already does, and work out which programme fits. No commitment afterwards.',
    includes: [
      'One-to-one with the tutor',
      'Camera optional for the student',
      'A parent can stay on the call or not',
      'A written summary of what we would suggest',
    ],
    highlight: true,
  },
  {
    id: 'small-group',
    name: 'Small group coding',
    amountMinor: 2200,
    currency: 'GBP',
    unit: 'per session',
    durationMinutes: 45,
    description:
      'Three to six students, grouped by what they are working on rather than by age alone.',
    includes: [
      '45 minutes, same day and time each week',
      'Grouped by ability and learning needs',
      'Lesson materials to keep',
      'A short progress note each half term',
    ],
  },
  {
    id: 'one-to-one',
    name: 'One-to-one tuition',
    amountMinor: 4000,
    currency: 'GBP',
    unit: 'per session',
    durationMinutes: 45,
    description:
      'Fully personalised sessions for a student who needs more individual support, or who is working towards something specific.',
    includes: [
      '45 minutes, entirely led by your child’s needs',
      'Pace and content adjusted every session',
      'Tutor feedback after each session',
      'Flexible scheduling',
    ],
  },
  {
    id: 'one-to-one-block',
    name: 'One-to-one, block of six',
    amountMinor: 22000,
    currency: 'GBP',
    unit: 'per block',
    durationMinutes: 45,
    description:
      'Six one-to-one sessions booked together. Works out cheaper per session and gives a topic room to actually land.',
    includes: [
      'Six 45-minute sessions',
      'Saves £20 against booking individually',
      'A plan agreed at the start of the block',
      'A written summary at the end',
    ],
  },
] as const

export function formatPrice(amountMinor: number, currency: 'GBP' = 'GBP') {
  if (amountMinor === 0) return 'Free'
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency,
    minimumFractionDigits: amountMinor % 100 === 0 ? 0 : 2,
  }).format(amountMinor / 100)
}
