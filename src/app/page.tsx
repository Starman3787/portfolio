import { cv, dateRange, projects, site, skills, statusLabel, usedSkillIds, type Project } from '@/lib'
import { Questions, SiteName } from '@/components/SiteName'

const groups = ['Software', 'Infrastructure', 'Hardware', 'Engineering']

// Top-level projects by start date, each followed by its side projects.
const rows = projects
  .filter((p) => !p.parent)
  .flatMap((p) => [p, ...projects.filter((c) => c.parent === p.slug)])

function Row({ p, id }: { p: Project; id?: string }) {
  const parent = projects.find((x) => x.slug === p.parent)
  const href = `/projects/${p.slug}/`
  const label = parent ? `${p.kind}, side project of ${parent.title}` : p.kind
  return (
    <div id={id} className={parent ? 'row side' : 'row'}>
      <a className="thumb" href={href}>
        {p.thumb ? (
          <picture>
            <source type="image/webp" srcSet={p.thumb.webp} />
            <img src={p.thumb.src} alt="" loading="lazy" />
          </picture>
        ) : <div className="ph" />}
      </a>
      <div className="text">
        <b><a href={href}>{p.title}</a></b> ({label})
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
      <SiteName home />
      <div className="wrap">
        <p>{site.intro}</p>
        <p>
          <a href="#projects">Projects</a> · <a href="#work">Work</a> · <a href="#skills">Skills</a> · <a href="/cv/">CV</a> ·{' '}
          <a href={site.github}>GitHub</a> · <a href={`mailto:${site.email}`}>Email</a>
        </p>

        <h2 id="projects">Projects</h2>
        <p className="flush">[Oldest first.]</p>
        {rows.map((p) => {
          const first = !seen.has(p.kind)
          seen.add(p.kind)
          return <Row key={p.slug} p={p} id={first ? p.kind : undefined} />
        })}

        <h2 id="work">Work</h2>
        <table className="work">
          <tbody>
            {cv.experience.map((e) => (
              <tr key={e.dates + e.role}><td>{e.dates}</td><td>{e.role}, {e.org}</td></tr>
            ))}
            {cv.education.map((e) => (
              <tr key={e.dates + e.place}><td>Education</td><td>{e.place}, {e.dates}</td></tr>
            ))}
          </tbody>
        </table>
        <p><a href="/cv/">Full CV</a></p>

        <h2 id="skills">Skills</h2>
        <ul>
          {groups.map((g) => (
            <li key={g}>
              <b>{g}:</b>{' '}
              {skills.filter((k) => k.group === g).map((k, i) => (
                <span key={k.id}>
                  {i > 0 && ', '}
                  {usedSkillIds.has(k.id) ? <a href={`/skills/${k.id}/`}>{k.name}</a> : k.name}
                </span>
              ))}
            </li>
          ))}
        </ul>
        <p className="small">[Each skill links to the projects where I used it.]</p>

        <Questions />
      </div>
    </>
  )
}
