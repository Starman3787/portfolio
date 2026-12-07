import type { Metadata } from 'next'
import { cv, dateRange, projects, site, skills, title } from '@/lib'

export const metadata: Metadata = { title: title('CV'), description: cv.summary }

const groups = ['Software', 'Infrastructure', 'Hardware', 'Engineering']

export default function CvPage() {
  return (
    <div className="wrap cv">
      <p className="np" style={{ margin: '10px 0 0' }}><a className="site-name" style={{ margin: 0 }} href="/">{site.name}</a></p>
      <p className="np" style={{ margin: '8px 0 0' }}><a href="/">← Back</a> · <a href="/cv.pdf">Download as PDF</a></p>

      <h1>{site.name}</h1>
      <p>
        {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · <a href={site.github}>{site.github.replace('https://', '')}</a>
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
          <div><a href={`/projects/${p.slug}/`}><b>{p.title}</b></a>: {p.summary}</div>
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
    </div>
  )
}
