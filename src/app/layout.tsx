import type { Metadata } from 'next'
import { site } from '@/lib'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: '%s — ' + site.name },
  description: site.intro,
  openGraph: { siteName: site.name, locale: 'en_GB', type: 'website' },
  twitter: { card: 'summary_large_image' },
  alternates: { canonical: '/' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
