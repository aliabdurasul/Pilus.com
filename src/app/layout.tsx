import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { LocaleProvider } from '@/components/i18n/locale-provider'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Pilus — Knowledge Graph for Biological Sciences',
  description: 'Note-taking and knowledge graph platform for biological sciences. Connect genes, papers, organisms, and processes.',
  openGraph: {
    title: 'Pilus — Knowledge Graph for Biological Sciences',
    description: 'Note-taking and knowledge graph platform for biological sciences.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <LocaleProvider defaultLocale="en">{children}</LocaleProvider>
      </body>
    </html>
  )
}
