import type { Metadata } from 'next'
import { site } from '@/lib'
import './globals.css'

export const metadata: Metadata = { title: site.name, description: site.intro }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
