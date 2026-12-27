import Link from 'next/link'
import { site } from '@/lib'

export function SiteName({ home = false }: { home?: boolean }) {
  return home ? <h1 className="site-name">{site.name}</h1> : <Link className="site-name" href="/">{site.name}</Link>
}

export function Questions() {
  if (!site.linkedin) return null
  return (
    <p className="small" style={{ marginTop: 48 }}>
      Questions? <a href={site.linkedin}>Message me on LinkedIn</a>.
    </p>
  )
}
