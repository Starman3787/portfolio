import { readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import sharp from 'sharp'
import { parse } from 'yaml'
import { visit } from 'unist-util-visit'
import rehypeSlug from 'rehype-slug'
import { assets, defineCollection, defineConfig, s } from 'velite'

const skillList = parse(readFileSync('content/skills.yml', 'utf8')) as { id: string }[]
const skillIds = new Set(skillList.map((k) => k.id))

// First local image of each project body, keyed by index.mdx path (used as the list thumbnail).
const firstImage = new Map<string, { src: string; width: number }>()

// scripts/images.mjs writes `<name>.webp` (max 1600 wide) and `<name>-800.webp` (only if the original is wider than 800).
const webpPath = (src: string, suffix = '') => src.replace(/\.(jpe?g|png)$/i, `${suffix}.webp`)
const webpSrcset = (src: string, width: number) => {
  const full = `${webpPath(src)} ${Math.min(width, 1600)}w`
  return width > 800 ? `${webpPath(src, '-800')} 800w, ${full}` : full
}

// Wraps local images in <picture> with WebP sources, and sets width/height so the page does not shift while they load.
const rehypeImageSize = () => async (tree: any, file: any) => {
  const found: { img: any; parent: any; index: number }[] = []
  visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
    if (node.tagName === 'img' && String(node.properties?.src).startsWith('/static/') && parent && index !== undefined) {
      found.push({ img: node, parent, index })
    }
  })
  for (const { img, parent, index } of found) {
    const src = String(img.properties.src)
    const { width, height } = await sharp(assets.get(basename(src))!).metadata()
    img.properties.width = width
    img.properties.height = height
    img.properties.loading = 'lazy'
    parent.children[index] = {
      type: 'element',
      tagName: 'picture',
      properties: {},
      children: [
        { type: 'element', tagName: 'source', properties: { type: 'image/webp', srcSet: webpSrcset(src, width!), sizes: '90vw' }, children: [] },
        img,
      ],
    }
    if (!firstImage.has(file.path)) firstImage.set(file.path, { src, width: width! })
  }
}

const projects = defineCollection({
  name: 'Project',
  pattern: 'projects/*/index.mdx',
  schema: s
    .object({
      title: s.string(),
      summary: s.string(),
      start: s.string().regex(/^\d{4}(-\d{2})?$/, 'start must be YYYY or YYYY-MM'),
      end: s.string().regex(/^\d{4}(-\d{2})?$/).optional(),
      updated: s.isodate().optional(),
      status: s.enum(['ongoing', 'complete', 'paused', 'abandoned']),
      kind: s.enum(['software', 'hardware', 'uni']),
      parent: s.string().optional(),
      cover: s.image().optional(),
      tags: s
        .array(s.string())
        .default([])
        .superRefine((tags, ctx) => {
          for (const t of tags) {
            if (!skillIds.has(t)) {
              ctx.addIssue({ code: 'custom', message: `Unknown skill tag "${t}" — add it to content/skills.yml` })
            }
          }
        }),
      links: s.array(s.object({ label: s.string(), url: s.string() })).default([]),
      cv: s.boolean().default(false),
      draft: s.boolean().default(false),
      toc: s.toc({ minDepth: 3, maxDepth: 3 }),
      body: s.mdx({ rehypePlugins: [rehypeSlug, rehypeImageSize] }),
    })
    .transform((data, { meta }) => {
      const t = data.cover ?? firstImage.get(meta.path!)
      // Thumbnails are at most 240px wide, so the 800px WebP is plenty (or the only WebP, for small originals).
      const thumb = t ? { src: t.src, webp: webpPath(t.src, t.width > 800 ? '-800' : '') } : null
      return { ...data, slug: basename(dirname(meta.path!)), thumb }
    }),
})

const site = defineCollection({
  name: 'Site',
  pattern: 'site.yml',
  single: true,
  schema: s.object({ name: s.string(), email: s.string(), github: s.string(), location: s.string(), intro: s.string() }),
})

const cv = defineCollection({
  name: 'Cv',
  pattern: 'cv.yml',
  single: true,
  schema: s.object({
    summary: s.string(),
    experience: s.array(s.object({ dates: s.string(), role: s.string(), org: s.string(), orgUrl: s.string().optional(), note: s.string() })),
    education: s.array(s.object({ dates: s.string(), place: s.string(), course: s.string(), note: s.string().optional() })),
    other: s.array(s.string()),
  }),
})

const skills = defineCollection({
  name: 'Skill',
  pattern: 'skills.yml',
  schema: s.object({ id: s.slug('skill'), name: s.string(), group: s.enum(['Software', 'Infrastructure', 'Hardware', 'Engineering']) }),
})

export default defineConfig({
  root: 'content',
  output: { data: '.velite', assets: 'public/static', base: '/static/', name: '[name]-[hash:8].[ext]', clean: true },
  collections: { site, cv, skills, projects },
  prepare: ({ projects }) => {
    if (process.env.NODE_ENV === 'production') {
      for (let i = projects.length - 1; i >= 0; i--) if (projects[i].draft) projects.splice(i, 1)
    }
  },
})
