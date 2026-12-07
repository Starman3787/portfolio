import type { MetadataRoute } from 'next'
import { abs, projects, skills, usedSkillIds } from '@/lib'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: abs('/') },
    { url: abs('/cv/') },
    ...projects.map((p) => ({ url: abs(`/projects/${p.slug}/`), ...(p.updated && { lastModified: p.updated }) })),
    ...skills.filter((k) => usedSkillIds.has(k.id)).map((k) => ({ url: abs(`/skills/${k.id}/`) })),
  ]
}
