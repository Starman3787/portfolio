import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { projectsUsing, skillName, skills, title, usedSkillIds } from '@/lib'
import { Questions, SiteName } from '@/components/SiteName'

export const dynamicParams = false
export const generateStaticParams = () => skills.filter((k) => usedSkillIds.has(k.id)).map((k) => ({ id: k.id }))

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: title(skillName(id)), description: `Projects where I used ${skillName(id)}.` }
}

export default async function SkillPage({ params }: Props) {
  const { id } = await params
  if (!usedSkillIds.has(id)) notFound()
  return (
    <>
      <SiteName />
      <div className="wrap">
        <p style={{ margin: '8px 0 0' }}><a href="/#skills">← Back to Skills</a></p>
        <h1>{skillName(id)}</h1>
        <p>Projects where I used it:</p>
        <ul>
          {projectsUsing(id).map((p) => (
            <li key={p.slug}><a href={`/projects/${p.slug}/`}>{p.title}</a> — {p.summary}</li>
          ))}
        </ul>
        <Questions />
      </div>
    </>
  )
}
