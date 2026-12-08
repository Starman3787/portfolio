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

// scripts/images.mjs writes `<name>.webp` (max 1600 wide), `<name>-800.webp` (only if the original is wider than 800) and `<name>-480.webp` (only if wider than 480).
const webpPath = (src: string, suffix = '') => src.replace(/\.(jpe?g|png)$/i, `${suffix}.webp`)
const webpSrcset = (src: string, width: number) => {
  const full = `${webpPath(src)} ${Math.min(width, 1600)}w`
  return width > 800 ? `${webpPath(src, '-800')} 800w, ${full}` : full
}

// Image title directives: `"width=400"`, `"width=50%"`, `"center"` (whitespace-separated, any order). Other words stay as the title.
const parseImageTitle = (title: string, where: string) => {
  let max: { value: string; px?: number; pct?: number } | undefined
  let center = false
  const rest: string[] = []
  for (const tok of title.split(/\s+/).filter(Boolean)) {
    if (tok === 'center') center = true
    else if (tok.startsWith('width=')) {
      const v = tok.slice(6)
      const m = /^(\d+(?:\.\d+)?)(%?)$/.exec(v)
      if (!m || Number(m[1]) <= 0) throw new Error(`Invalid image width "${v}" in ${where}: use width=<number> (pixels) or width=<number>% (greater than 0)`)
      max = m[2] ? { value: `${m[1]}%`, pct: Number(m[1]) } : { value: `${m[1]}px`, px: Number(m[1]) }
    } else rest.push(tok)
  }
  return { max, center, title: rest.join(' ') }
}

// Chapters are written as `###`; shift headings up one level so they nest under the page's <h1> (### -> h2, #### -> h3, ...). Runs after rehype-slug, so ids are unchanged.
const rehypeShiftHeadings = () => (tree: any) => {
  visit(tree, 'element', (node: any) => {
    const m = /^h([3-6])$/.exec(node.tagName)
    if (m) node.tagName = `h${Number(m[1]) - 1}`
  })
}

// Wraps local images in <picture> with WebP sources, and sets width/height so the page does not shift while they load.
const rehypeImageSize = () => async (tree: any, file: any) => {
  let imageNo = 0 // per-file counter: the first image is the likely LCP element
  const found: { img: any; parent: any; index: number }[] = []
  visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
    if (node.tagName === 'img' && !String(node.properties?.alt ?? '').trim()) {
      throw new Error(`Image without alt text in ${file.path}: ${node.properties?.src}. Write it as ![describe the image](src).`)
    }
    if (node.tagName === 'img' && String(node.properties?.src).startsWith('/static/') && parent && index !== undefined) {
      found.push({ img: node, parent, index })
    }
  })
  for (const { img, parent, index } of found) {
    const src = String(img.properties.src)
    let sizes = '90vw'
    if (typeof img.properties.title === 'string') {
      const opts = parseImageTitle(img.properties.title, `${file.path} (image ${src})`)
      if (opts.max || opts.center) {
        let style = ''
        if (opts.max) {
          style = `max-width: ${opts.max.value}`
          sizes = opts.max.px !== undefined ? `(max-width: ${opts.max.px}px) 90vw, ${opts.max.px}px` : `${+(opts.max.pct! * 0.9).toFixed(2)}vw`
        }
        if (opts.center) style += `${style ? '; ' : ''}margin-left: auto; margin-right: auto`
        img.properties.style = style
        if (opts.title) img.properties.title = opts.title
        else delete img.properties.title
      }
    }
    const { width, height } = await sharp(assets.get(basename(src))!).metadata()
    img.properties.width = width
    img.properties.height = height
    const first = imageNo++ === 0
    img.properties.loading = first ? 'eager' : 'lazy'
    if (first) img.properties.fetchPriority = 'high'
    img.properties.decoding = 'async'
    parent.children[index] = {
      type: 'element',
      tagName: 'picture',
      properties: {},
      children: [
        { type: 'element', tagName: 'source', properties: { type: 'image/webp', srcSet: webpSrcset(src, width!), sizes }, children: [] },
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
      body: s.mdx({ rehypePlugins: [rehypeSlug, rehypeShiftHeadings, rehypeImageSize] }),
    })
    .transform((data, { meta }) => {
      const t = data.cover ?? firstImage.get(meta.path!)
      // Thumbnails are at most 240px wide: `webp480` (only if the original is wider than 480) and `webp` (the 800px
      // WebP, or the full-size one for originals up to 800px wide, whose width is `webpWidth`).
      const thumb = t
        ? {
            src: t.src,
            webp: webpPath(t.src, t.width > 800 ? '-800' : ''),
            webpWidth: Math.min(t.width, 800),
            webp480: t.width > 480 ? webpPath(t.src, '-480') : null,
          }
        : null
      return { ...data, slug: basename(dirname(meta.path!)), thumb }
    }),
})

const site = defineCollection({
  name: 'Site',
  pattern: 'site.yml',
  single: true,
  schema: s.object({ name: s.string(), url: s.string().default('https://jameschrysaphiades.com'), email: s.string(), github: s.string(), location: s.string(), intro: s.string() }),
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
    // A side project whose parent is missing would silently vanish from the home page.
    for (const p of projects) {
      if (!p.parent) continue
      const parent = projects.find((x) => x.slug === p.parent)
      if (!parent) throw new Error(`content/projects/${p.slug}: parent "${p.parent}" doesn't exist — use the parent's folder name`)
      if (parent.parent) throw new Error(`content/projects/${p.slug}: parent "${p.parent}" is itself a side project — side projects can't be nested`)
    }
    if (process.env.NODE_ENV === 'production') {
      for (let i = projects.length - 1; i >= 0; i--) if (projects[i].draft) projects.splice(i, 1)
    }
  },
})
