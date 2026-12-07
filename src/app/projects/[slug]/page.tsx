import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { abs, bySlug, formatDate, kindLabel, projects, sideProjects, site, skillName, statusLabel } from '@/lib'
import { MDXContent } from '@/components/MDXContent'
import { Contents } from '@/components/Contents'
import { Questions, SiteName } from '@/components/SiteName'

export const dynamicParams = false
export const generateStaticParams = () => projects.map((p) => ({ slug: p.slug }))

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = bySlug((await params).slug)
  if (!p) return {}
  const path = `/projects/${p.slug}`
  return {
    title: p.title,
    description: p.summary,
    alternates: { canonical: path },
    openGraph: { siteName: site.name, locale: 'en_GB', type: 'article', url: path, ...(p.thumb && { images: [abs(p.thumb.src)] }) },
  }
}

export default async function ProjectPage({ params }: Props) {
  const p = bySlug((await params).slug)
  if (!p) notFound()
  const kind = kindLabel[p.kind]
  const side = sideProjects(p.slug)
  return (
    <>
      <SiteName />
      <div className="wrap">
        <p style={{ margin: '8px 0 0' }}><Link href={`/#${p.kind}`}>← Back to {kind}</Link></p>
        <h1>{p.title}</h1>
        <p className="small flush">
          Started {p.start}{p.updated && ` · last updated ${formatDate(p.updated)}`}
          <br />
          <b>Progress: {statusLabel[p.status]}</b>
        </p>

        <MDXContent code={p.body} components={{ Contents: () => <Contents toc={p.toc} /> }} />

        {side.length > 0 && (
          <p>
            Side projects:{' '}
            {side.map((c, i) => (
              <span key={c.slug}>{i > 0 && ', '}<Link href={`/projects/${c.slug}`}>{c.title}</Link></span>
            ))}
            .
          </p>
        )}
        {p.links.length > 0 && (
          <ul>
            {p.links.map((l) => (
              <li key={l.url}><a href={l.url}>{l.label}</a></li>
            ))}
          </ul>
        )}

        {p.tags.length > 0 && (
          <p className="small" style={{ marginTop: 48 }}>
            Skills:{' '}
            {p.tags.map((t, i) => (
              <span key={t}>{i > 0 && ', '}<Link href={`/skills/${t}`}>{skillName(t)}</Link></span>
            ))}
          </p>
        )}
        <p className="small" style={p.tags.length ? undefined : { marginTop: 48 }}>
          <Link href="/">{site.name}</Link> » <Link href="/#projects">Projects</Link> » <Link href={`/#${p.kind}`}>{kind}</Link> » <Link href={`/projects/${p.slug}`}>{p.title}</Link>
        </p>
        <p className="small">Questions? <a href={`mailto:${site.email}`}>Email me</a>.</p>
      </div>
    </>
  )
}
