import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, extname, join } from 'node:path'
import sharp from 'sharp'
import { parse } from 'yaml'
import { visit } from 'unist-util-visit'
import rehypeSlug from 'rehype-slug'
import { assets, defineCollection, defineConfig, s } from 'velite'

const skillList = parse(readFileSync('content/skills.yml', 'utf8')) as { id: string }[]
const skillIds = new Set(skillList.map((k) => k.id))

// First local image of each project body, keyed by index.mdx path (used as the list thumbnail).
const firstImage = new Map<string, { src: string; width: number }>()

// Every image and video on a project page is scaled to fit inside the same box, never cropped or stretched.
const MEDIA_MAX_WIDTH = 800
const MEDIA_MAX_HEIGHT = 600
const fitWidth = (w: number, h: number) => Math.round(Math.min(w, MEDIA_MAX_WIDTH, (MEDIA_MAX_HEIGHT * w) / h))
// Image size as displayed, i.e. after EXIF rotation (phone photos store portrait shots as rotated landscape).
const imageSize = async (file: string) => {
  const m = await sharp(file).metadata()
  return (m.orientation ?? 1) >= 5 ? { width: m.height!, height: m.width! } : { width: m.width!, height: m.height! }
}

// scripts/images.mjs writes `<name>.webp` (max 1600 wide), `<name>-800.webp` (only if the original is wider than 800) and `<name>-480.webp` (only if wider than 480).
const webpPath = (src: string, suffix = '') => src.replace(/\.(jpe?g|png)$/i, `${suffix}.webp`)
const webpSrcset = (src: string, width: number) => {
  const full = `${webpPath(src)} ${Math.min(width, 1600)}w`
  return width > 800 ? `${webpPath(src, '-800')} 800w, ${full}` : full
}

// Videos use the image syntax: `![alt](./images/clip.mp4)`. Cloudflare Pages rejects files over 25 MiB.
const videoTypes: Record<string, string> = { '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime' }
const maxVideoBytes = 25 * 1024 * 1024
// Audio uses the same syntax (`![alt](./audio/clip.mp3)`) and the same size limit. Never probed or converted.
const audioTypes: Record<string, string> = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg' }

// Width/height from ffprobe (swapped for 90/270 degree rotation). Returns undefined if ffprobe is missing or fails.
const probeVideo = (file: string) => {
  try {
    const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_streams', '-of', 'json', file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    const st = JSON.parse(out).streams?.[0]
    if (!st?.width || !st?.height) return undefined
    const rot = Number(st.tags?.rotate ?? st.side_data_list?.find((d: any) => d.rotation !== undefined)?.rotation ?? 0)
    return Math.abs(rot) % 180 === 90 ? { width: st.height as number, height: st.width as number } : { width: st.width as number, height: st.height as number }
  } catch {
    return undefined
  }
}

// Poster = first frame as JPEG, written next to the copied assets (public/static/<video>-poster.jpg) so scripts/images.mjs makes its WebP variants.
// Needs ffmpeg on PATH; returns undefined (no poster, no thumbnail) if it is missing or fails. Skipped if the poster is newer than the video.
const posterFor = (videoSrc: string, original: string) => {
  const posterSrc = videoSrc.replace(/\.[^./]+$/, '-poster.jpg')
  const out = join('public/static', basename(posterSrc))
  try {
    if (!existsSync(out) || statSync(out).mtimeMs < statSync(original).mtimeMs) {
      mkdirSync('public/static', { recursive: true })
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', original, '-frames:v', '1', '-q:v', '3', out], { stdio: 'ignore' })
    }
    return { src: posterSrc, file: out }
  } catch {
    return undefined
  }
}

// Image/video title directives: `"width=400"`, `"width=50%"`, `"center"`, `"loop"` (videos and audio only) (whitespace-separated, any order). Other words stay as the title.
const parseImageTitle = (title: string, where: string) => {
  let max: { value: string; px?: number; pct?: number } | undefined
  let center = false
  let loop = false
  const rest: string[] = []
  for (const tok of title.split(/\s+/).filter(Boolean)) {
    if (tok === 'center') center = true
    else if (tok === 'loop') loop = true
    else if (tok.startsWith('width=')) {
      const v = tok.slice(6)
      const m = /^(\d+(?:\.\d+)?)(%?)$/.exec(v)
      if (!m || Number(m[1]) <= 0) throw new Error(`Invalid width "${v}" in ${where}: use width=<number> (pixels) or width=<number>% (greater than 0). Other directives: center, loop (videos and audio only)`)
      max = m[2] ? { value: `${m[1]}%`, pct: Number(m[1]) } : { value: `${m[1]}px`, px: Number(m[1]) }
    } else rest.push(tok)
  }
  return { max, center, loop, title: rest.join(' ') }
}

// Chapters are written as `###`; shift headings up one level so they nest under the page's <h1> (### -> h2, #### -> h3, ...). Runs after rehype-slug, so ids are unchanged.
const rehypeShiftHeadings = () => (tree: any) => {
  visit(tree, 'element', (node: any) => {
    const m = /^h([3-6])$/.exec(node.tagName)
    if (m) node.tagName = `h${Number(m[1]) - 1}`
  })
}

// Wraps local images in <picture> with WebP sources, and sets width/height so the page does not shift while they load.
// Local .mp4/.webm/.mov files become <video> elements and .mp3/.m4a/.wav/.ogg files <audio> elements instead (no sharp, no <picture>).
const rehypeImageSize = () => async (tree: any, file: any) => {
  let imageNo = 0 // per-file counter: the first image is the likely LCP element
  let firstMedia = true // the first image or video of the page is the project's thumbnail
  const found: { img: any; parent: any; index: number }[] = []
  visit(tree, 'element', (node: any, index: number | undefined, parent: any) => {
    if (node.tagName === 'img' && !String(node.properties?.alt ?? '').trim()) {
      throw new Error(`Image, video or audio without alt text in ${file.path}: ${node.properties?.src}. Write it as ![describe what it shows or plays](src).`)
    }
    if (node.tagName === 'img' && String(node.properties?.src).startsWith('/static/') && parent && index !== undefined) {
      found.push({ img: node, parent, index })
    }
  })
  for (const { img, parent, index } of found) {
    const src = String(img.properties.src)
    const original = assets.get(basename(src))!
    const videoType = videoTypes[extname(original).toLowerCase()]
    const audioType = audioTypes[extname(original).toLowerCase()]
    let loop = false
    let cap: { px?: number; pct?: number } = {}
    if (typeof img.properties.title === 'string') {
      const opts = parseImageTitle(img.properties.title, `${file.path} (${videoType ? 'video' : audioType ? 'audio' : 'image'} ${src})`)
      if (opts.loop && !videoType && !audioType) throw new Error(`"loop" only works on videos and audio, but ${file.path} uses it on image ${src}`)
      loop = opts.loop
      if (opts.max) cap = { px: opts.max.px, pct: opts.max.pct }
      if (opts.center) img.properties.style = 'margin-left: auto; margin-right: auto'
      if (opts.title) img.properties.title = opts.title
      else delete img.properties.title
    }
    // Width inside the standard box; a "width=" directive can only make it smaller.
    const sizeStyle = (w: number, h: number) => {
      const px = Math.min(fitWidth(w, h), cap.px ?? Infinity)
      const style = `width: ${px}px${cap.pct ? `; max-width: min(100%, ${cap.pct}%)` : ''}`
      img.properties.style = img.properties.style ? `${style}; ${img.properties.style}` : style
      return `(max-width: ${Math.ceil(px / 0.9)}px) 90vw, ${px}px`
    }
    if (audioType) {
      const bytes = statSync(original).size
      if (bytes > maxVideoBytes) {
        throw new Error(`Audio too large: ${original} is ${(bytes / 1048576).toFixed(1)} MiB (limit 25 MiB for Cloudflare Pages), used in ${file.path}. Compress it, e.g. ffmpeg -i in.wav -codec:a libmp3lame -b:a 128k out.mp3`)
      }
      // Fixed width like other media so it lines up with images; no thumbnail, no first-media or first-image slot.
      const style = `width: ${Math.min(MEDIA_MAX_WIDTH, cap.px ?? Infinity)}px${cap.pct ? `; max-width: min(100%, ${cap.pct}%)` : ''}`
      const props: Record<string, any> = { controls: true, preload: 'none', style: img.properties.style ? `${style}; ${img.properties.style}` : style, ariaLabel: img.properties.alt }
      if (loop) props.loop = true
      if (img.properties.title) props.title = img.properties.title
      parent.children[index] = {
        type: 'element',
        tagName: 'audio',
        properties: props,
        children: [
          { type: 'element', tagName: 'source', properties: { src, type: audioType }, children: [] },
          { type: 'element', tagName: 'a', properties: { href: src }, children: [{ type: 'text', value: 'Download the audio' }] },
        ],
      }
      continue
    }
    if (videoType) {
      const bytes = statSync(original).size
      if (bytes > maxVideoBytes) {
        throw new Error(`Video too large: ${original} is ${(bytes / 1048576).toFixed(1)} MiB (limit 25 MiB for Cloudflare Pages), used in ${file.path}. Compress it, e.g. ffmpeg -i in.mp4 -vcodec libx264 -crf 28 -preset slow -an out.mp4`)
      }
      const dims = probeVideo(original)
      const props: Record<string, any> = loop
        ? { autoPlay: true, muted: true, loop: true, playsInline: true }
        : { controls: true, preload: 'metadata', playsInline: true }
      if (dims) {
        Object.assign(props, dims)
        sizeStyle(dims.width, dims.height)
      } else img.properties.style = `width: ${MEDIA_MAX_WIDTH}px${img.properties.style ? `; ${img.properties.style}` : ''}`
      const poster = posterFor(src, original)
      if (poster) props.poster = poster.src
      if (firstMedia) {
        firstMedia = false
        if (poster && !firstImage.has(file.path)) firstImage.set(file.path, { src: poster.src, width: (await imageSize(poster.file)).width })
      }
      if (img.properties.style) props.style = img.properties.style
      if (img.properties.title) props.title = img.properties.title
      props.ariaLabel = img.properties.alt
      parent.children[index] = {
        type: 'element',
        tagName: 'video',
        properties: props,
        children: [
          { type: 'element', tagName: 'source', properties: { src, type: videoType }, children: [] },
          { type: 'element', tagName: 'a', properties: { href: src }, children: [{ type: 'text', value: 'Download the video' }] },
        ],
      }
      continue
    }
    const { width, height } = await imageSize(original)
    img.properties.width = width
    img.properties.height = height
    const sizes = sizeStyle(width, height)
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
    if (firstMedia) {
      firstMedia = false
      firstImage.set(file.path, { src, width: width! })
    }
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
  schema: s.object({ name: s.string(), url: s.string().default('https://jameschrysaphiades.com'), linkedin: s.string().optional(), github: s.string(), location: s.string(), intro: s.string() }),
})

const cv = defineCollection({
  name: 'Cv',
  pattern: 'cv.yml',
  single: true,
  schema: s.object({
    summary: s.string(),
    // `project` is the slug of the project page the heading links to.
    experience: s.array(s.object({ dates: s.string(), role: s.string(), org: s.string(), orgUrl: s.string().optional(), project: s.string().optional(), note: s.string(), points: s.array(s.string()) })),
    projects: s.array(s.object({ dates: s.string(), title: s.string(), project: s.string(), points: s.array(s.string()) })),
    education: s.array(s.object({ dates: s.string(), place: s.string(), course: s.string(), note: s.string() })),
    skills: s.array(s.object({ name: s.string(), items: s.string() })),
    work: s.array(s.object({ dates: s.string(), role: s.string(), org: s.string() })),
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
  prepare: ({ projects, cv }) => {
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
    for (const { project } of [...cv.experience, ...cv.projects]) {
      if (project && !projects.some((p) => p.slug === project)) throw new Error(`content/cv.yml: project "${project}" doesn't exist — use the project's folder name`)
    }
  },
})
