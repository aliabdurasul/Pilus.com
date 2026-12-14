import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LocaleProvider } from '@/lib/i18n-context'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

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
    <html lang="tr" className={inter.className}>
      <body className="antialiased">
        <LocaleProvider defaultLocale="tr">{children}</LocaleProvider>
      </body>
    </html>
  )
}
