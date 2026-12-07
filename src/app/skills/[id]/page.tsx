import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { projectsUsing, skillName, skills, usedSkillIds } from '@/lib'
import { Questions, SiteName } from '@/components/SiteName'

export const dynamicParams = false
export const generateStaticParams = () => skills.filter((k) => usedSkillIds.has(k.id)).map((k) => ({ id: k.id }))

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  return { title: skillName(id), description: `Projects where I used ${skillName(id)}.`, alternates: { canonical: `/skills/${id}` } }
}

export default async function SkillPage({ params }: Props) {
  const { id } = await params
  if (!usedSkillIds.has(id)) notFound()
  return (
    <>
      <header><SiteName /></header>
      <main id="main" className="wrap">
        <p style={{ margin: '8px 0 0' }}><Link href="/#skills">← Back to Skills</Link></p>
        <h1>{skillName(id)}</h1>
        <p>Projects where I used it:</p>
        <ul>
          {projectsUsing(id).map((p) => (
            <li key={p.slug}><Link href={`/projects/${p.slug}`}>{p.title}</Link> — {p.summary}</li>
          ))}
        </ul>
      </main>
      <footer className="wrap"><Questions /></footer>
    </>
  )
}
