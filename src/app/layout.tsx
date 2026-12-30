import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LocaleProvider } from '@/lib/i18n-context'
import { ToastProvider } from '@/components/ui/toast'

// Single source of truth for the font token: tailwind.config.js references
// var(--font-sans), so the Inter instance must expose exactly that variable.
const inter = Inter({ subsets: ['latin'], variable: '--font-sans' })

export const metadata: Metadata = {
  title: 'Pilus — İşletmenizin Instagram Reels\'i',
  description: 'Fotoğrafınızdan profesyonel Instagram Reels\'i oluşturun. AI destekli reklam metinleri, önizleme ve sizin onayınızla yayınlayın.',
  openGraph: {
    title: 'Pilus — İşletmenizin Instagram Reels\'i',
    description: 'Fotoğrafınızdan profesyonel Instagram Reels\'i oluşturun.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="tr" className={inter.variable}>
      <body className="font-sans antialiased">
        <LocaleProvider defaultLocale="tr">
          <ToastProvider>{children}</ToastProvider>
        </LocaleProvider>
      </body>
    </html>
  )
}
