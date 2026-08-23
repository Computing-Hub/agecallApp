import type { Metadata, Viewport } from 'next'
import { DisplayModeScript } from '@/components/a11y/display-mode'
import { SkipLink } from '@/components/a11y/skip-link'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Coderra Neurodiverse Computing — Learn computing differently',
    template: '%s | Coderra Neurodiverse Computing',
  },
  description:
    'Specialist online Computer Science tuition designed around the learner — with clear explanations, practical coding and a calmer way to learn.',
}

/**
 * `maximumScale` is deliberately absent: pinch-zoom must always work.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0d6b68',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <DisplayModeScript />
      </head>
      <body>
        <SkipLink />
        {children}
      </body>
    </html>
  )
}
