import { cv, projects as all, site, skills } from '#site/content'

export type Project = (typeof all)[number]
export { cv, site, skills }

export const projects = [...all].sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title))

export const kindLabel = { software: 'Software', hardware: 'Hardware', uni: 'Uni' }
export const statusLabel = { ongoing: 'Ongoing', complete: 'Complete', paused: 'Paused', abandoned: 'Abandoned' }

export const bySlug = (slug: string) => projects.find((p) => p.slug === slug)
export const sideProjects = (slug: string) => projects.filter((p) => p.parent === slug)
export const projectsUsing = (skillId: string) => projects.filter((p) => p.tags.includes(skillId))
export const skillName = (id: string) => skills.find((k) => k.id === id)!.name
export const usedSkillIds = new Set(projects.flatMap((p) => p.tags))

export function dateRange(p: Project) {
  if (p.end) return `${p.start} – ${p.end}`
  return p.status === 'ongoing' ? `${p.start} – now` : p.start
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' })

// Absolute URL for a site path or asset src.
export const abs = (path: string) => new URL(path, site.url).href
