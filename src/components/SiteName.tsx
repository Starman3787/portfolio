import Link from 'next/link'
import { site } from '@/lib'

export function SiteName({ home = false }: { home?: boolean }) {
  return home ? <div className="site-name">{site.name}</div> : <Link className="site-name" href="/">{site.name}</Link>
}

export function Questions() {
  return (
    <p className="small" style={{ marginTop: 48 }}>
      Questions? <a href={`mailto:${site.email}`}>Email me</a>.
    </p>
  )
}
