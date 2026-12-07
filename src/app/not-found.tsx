import Link from 'next/link'
import type { Metadata } from 'next'
import { SiteName } from '@/components/SiteName'

export const metadata: Metadata = { title: 'Not found', robots: { index: false } }

export default function NotFound() {
  return (
    <>
      <header><SiteName /></header>
      <main id="main" className="wrap">
        <h1>Not found</h1>
        <p>
          There's nothing at this address. Back to <Link href="/">home</Link>.
        </p>
      </main>
    </>
  )
}
