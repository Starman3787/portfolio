import Link from 'next/link'
import type { Metadata } from 'next'
import { cv, dateRange, projects, site, skills } from '@/lib'

export const metadata: Metadata = { title: 'CV', description: cv.summary, alternates: { canonical: '/cv/' } }

const groups = ['Software', 'Infrastructure', 'Hardware', 'Engineering']

export default function CvPage() {
  return (
    <div className="wrap cv">
      <header>
        <p className="np" style={{ margin: '10px 0 0' }}><Link className="site-name" style={{ margin: 0 }} href="/">{site.name}</Link></p>
        <p className="np" style={{ margin: '8px 0 0' }}><Link href="/">← Back</Link> · <a href="/cv.pdf">Download as PDF</a></p>
      </header>

      <main id="main">
      <h1>{site.name}</h1>
      <p>
        {site.location} · {site.linkedin && <><a href={site.linkedin}>{site.linkedin.replace(/^https:\/\/(www\.)?|\/$/g, '')}</a> · </>}<a href={site.github}>{site.github.replace('https://', '')}</a>
      </p>
      <p style={{ marginTop: 12 }}>{cv.summary}</p>

      <h2>Experience</h2>
      {cv.experience.map((e) => (
        <div className="r" key={e.dates + e.role}>
          <span>{e.dates}</span>
          <div>
            <b>{e.role}</b>, {e.org}
            {e.orgUrl && <> (<a href={e.orgUrl}>{e.orgUrl.replace('https://', '')}</a>)</>}
            <br />
            {e.note}
          </div>
        </div>
      ))}

      <h2>Education</h2>
      {cv.education.map((e) => (
        <div className="r" key={e.dates + e.place}>
          <span>{e.dates}</span>
          <div><b>{e.place}</b>, {e.course}{e.note && <><br />{e.note}</>}</div>
        </div>
      ))}

      <h2>Selected projects</h2>
      {projects.filter((p) => p.cv).map((p) => (
        <div className="r" key={p.slug}>
          <span>{dateRange(p)}</span>
          <div><Link href={`/projects/${p.slug}`}><b>{p.title}</b></Link>: {p.summary}</div>
        </div>
      ))}

      <h2>Skills</h2>
      {groups.map((g) => (
        <div className="r" key={g}>
          <span>{g}</span>
          <div>{skills.filter((k) => k.group === g).map((k) => k.name).join(', ')}</div>
        </div>
      ))}

      <h2>Other</h2>
      <p>{cv.other.join(' · ')}</p>
      </main>
    </div>
  )
}
