import Link from 'next/link'
import { cv, dateRange, projects, site, skills, statusLabel, usedSkillIds, type Project } from '@/lib'
import { Questions, SiteName } from '@/components/SiteName'

const groups = ['Software', 'Infrastructure', 'Hardware', 'Engineering']

// Top-level projects by start date, each followed by its side projects.
const rows = projects
  .filter((p) => !p.parent)
  .flatMap((p) => [p, ...projects.filter((c) => c.parent === p.slug)])

const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  url: site.url,
  sameAs: [site.github, ...(site.linkedin ? [site.linkedin] : [])],
  knowsAbout: skills.filter((k) => usedSkillIds.has(k.id)).map((k) => k.name),
}

function Row({ p, id, index }: { p: Project; id?: string; index: number }) {
  const parent = projects.find((x) => x.slug === p.parent)
  const href = `/projects/${p.slug}` as const
  const eager = index < 3
  const sizes = parent ? '160px' : '240px'
  const label = parent ? `${p.kind}, side project of ${parent.title}` : p.kind
  return (
    <div id={id} className={parent ? 'row side' : 'row'}>
      <Link className="thumb" href={href} aria-hidden="true" tabIndex={-1}>
        {p.thumb ? (
          <picture>
            <source
              type="image/webp"
              srcSet={p.thumb.webp480 ? `${p.thumb.webp480} 480w, ${p.thumb.webp} ${p.thumb.webpWidth}w` : p.thumb.webp}
              sizes={p.thumb.webp480 ? sizes : undefined}
            />
            <img src={p.thumb.src} alt="" loading={eager ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : undefined} decoding="async" />
          </picture>
        ) : <div className="ph" />}
      </Link>
      <div className="text">
        <b><Link href={href}>{p.title}</Link></b> ({label})
        <div className="meta">{dateRange(p)} · Progress: {statusLabel[p.status]}</div>
        <div>{p.summary}</div>
      </div>
    </div>
  )
}

export default function Home() {
  const seen = new Set<string>()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
      <header><SiteName home /></header>
      <main id="main" className="wrap">
        <p>{site.intro}</p>
        <p>
          <a href="#projects">Projects</a> · <a href="#work">Work</a> · <a href="#skills">Skills</a> · <Link href="/cv">CV</Link> ·{' '}
          <a href={site.github}>GitHub</a>{site.linkedin && <> · <a href={site.linkedin}>LinkedIn</a></>}
        </p>

        <h2 id="projects">Projects</h2>
        <p className="flush">[Oldest first.]</p>
        {rows.map((p, i) => {
          const first = !seen.has(p.kind)
          seen.add(p.kind)
          return <Row key={p.slug} p={p} index={i} id={first ? p.kind : undefined} />
        })}

        <h2 id="work">Work</h2>
        <table className="work">
          <caption className="sr-only">Work and education</caption>
          <tbody>
            {[...cv.experience, ...cv.work].map((e) => (
              <tr key={e.dates + e.role}><th scope="row">{e.dates}</th><td>{e.role}, {e.org}</td></tr>
            ))}
            {cv.education.map((e) => (
              <tr key={e.dates + e.place}><th scope="row">Education</th><td>{e.place}, {e.dates}</td></tr>
            ))}
          </tbody>
        </table>
        <p><Link href="/cv">Full CV</Link></p>

        <h2 id="skills">Skills</h2>
        <ul>
          {groups.map((g) => (
            <li key={g}>
              <b>{g}:</b>{' '}
              {skills.filter((k) => k.group === g).map((k, i) => (
                <span key={k.id}>
                  {i > 0 && ', '}
                  {usedSkillIds.has(k.id) ? <Link href={`/skills/${k.id}`}>{k.name}</Link> : k.name}
                </span>
              ))}
            </li>
          ))}
        </ul>
        <p className="small">[Each skill links to the projects where I used it.]</p>

      </main>
      <footer className="wrap"><Questions /></footer>
    </>
  )
}
