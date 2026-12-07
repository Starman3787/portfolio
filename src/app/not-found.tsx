import Link from 'next/link'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Not found', robots: { index: false } }

export default function NotFound() {
  return (
    <div className="wrap">
      <p>
        Not found. Back to <Link href="/">home</Link>.
      </p>
    </div>
  )
}
