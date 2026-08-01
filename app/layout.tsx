import type { Metadata } from 'next'
import { Inter, Playfair_Display, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/shared/Providers'

// ── Body / UI face ────────────────────────────────────────────────────────────
// Inter: clean humanist sans. Carries almost all text in the product.
const inter = Inter({
  variable: '--font-inter',
  subsets:  ['latin'],
  display:  'swap',
})

// ── Display / headline face ───────────────────────────────────────────────────
// Playfair Display: serif with real character.
// Used ONLY for the biggest headline moments — sparingly.
const playfair = Playfair_Display({
  variable: '--font-playfair',
  subsets:  ['latin'],
  display:  'swap',
  weight:   ['400', '500', '600'],
  style:    ['normal', 'italic'],
})

// ── Utility / mono face ───────────────────────────────────────────────────────
// JetBrains Mono: technical metadata, small labels, numbers. Used sparingly.
const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jb-mono',
  subsets:  ['latin'],
  display:  'swap',
  weight:   ['400', '500'],
})

export const metadata: Metadata = {
  title:       'NOEA — AI Creative Partner',
  description: 'An AI creative partner that learns your Signature. Powered by IBM Granite and FLUX.1 Kontext Pro.',
  icons: {
    icon:  '/logo-circle.png',   // circle mark only — favicon
    apple: '/logo-circle.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
