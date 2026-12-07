import type { Metadata } from 'next'
import { site } from '@/lib'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: '%s — ' + site.name },
  description: site.intro,
  openGraph: { siteName: site.name, locale: 'en_GB', type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: `${site.name}: projects, work and CV` }] },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
  alternates: { canonical: '/' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  )
}
