import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { cv, site } from '@/lib'

export const metadata: Metadata = { title: 'CV', description: cv.summary, alternates: { canonical: '/cv/' } }

const bare = (url: string) => url.replace(/^https:\/\/((www|uk)\.)?|\/$/g, '')

function Entry({ title, project, url, dates, note, points }: { title: string; project?: string; url?: string; dates: string; note?: string; points?: string[] }) {
  let heading: ReactNode = title
  if (project) heading = <Link href={`/projects/${project}`}>{title}</Link>
  return (
    <div className="e">
      <div className="head">
        <h3>{heading}{url && <> (<a href={url}>{bare(url)}</a>)</>}</h3>
        <span>{dates}</span>
      </div>
      {note && <p>{note}</p>}
      {points && <ul>{points.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div>
  )
}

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
        {site.location} | <span className="po"><a href={site.url}>{bare(site.url)}</a> | </span><a href={site.github}>{bare(site.github)}</a>{site.linkedin && <> | <a href={site.linkedin}>{bare(site.linkedin)}</a></>}
      </p>
      <p className="profile">{cv.summary}</p>

      <h2>Experience</h2>
      {cv.experience.map((e) => (
        <Entry key={e.dates + e.role} title={`${e.role}, ${e.org}`} project={e.project} url={e.orgUrl} dates={e.dates} note={e.note} points={e.points} />
      ))}

      <h2>Projects</h2>
      {cv.projects.map((p) => <Entry key={p.project} {...p} />)}

      <h2>Education</h2>
      {cv.education.map((e) => (
        <Entry key={e.dates + e.place} title={`${e.course}, ${e.place}`} dates={e.dates} note={e.note} />
      ))}

      <h2>Skills</h2>
      {cv.skills.map((k) => <p key={k.name}><b>{k.name}:</b> {k.items}</p>)}

      <h2>Other Work</h2>
      {cv.work.map((e) => <Entry key={e.dates + e.role} title={`${e.role}, ${e.org}`} dates={e.dates} />)}
      </main>
    </div>
  )
}
