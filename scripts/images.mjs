// Usage: node scripts/images.mjs out/static
// For each .jpg/.jpeg/.png: writes <name>.webp (max 1600 wide), <name>-800.webp (only if wider than 800) and
// <name>-480.webp (only if wider than 480). EXIF rotation is applied to every output, then downscales/re-encodes the original in place (max 1600 wide;
// PNGs are palette-quantised, kept only if smaller). The original's mtime is restored afterwards, so a file whose
// WebP outputs are all newer than it is skipped entirely on later runs.
import { readFile, readdir, rename, stat, utimes, writeFile } from 'node:fs/promises'
import { join, parse } from 'node:path'
import sharp from 'sharp'

const dir = process.argv[2] ?? 'out/static'
const newer = async (out, src) => {
  try { return (await stat(out)).mtimeMs >= (await stat(src)).mtimeMs } catch { return false }
}

for (const file of await readdir(dir)) {
  if (!/\.(jpe?g|png)$/i.test(file)) continue
  const src = join(dir, file)
  const { dir: d, name, ext } = parse(src)
  // Phone photos store rotation in EXIF; use the displayed (rotated) width and bake the rotation in with .rotate().
  const meta = await sharp(src).metadata()
  const width = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width
  const outputs = [[join(d, `${name}.webp`), Math.min(width, 1600)]]
  if (width > 800) outputs.push([join(d, `${name}-800.webp`), 800])
  if (width > 480) outputs.push([join(d, `${name}-480.webp`), 480])

  let done = true
  for (const [out] of outputs) if (!(await newer(out, src))) done = false
  if (done) continue

  const st = await stat(src)
  // WebP first (from the untouched original), then shrink the original.
  for (const [out, w] of outputs) {
    if (await newer(out, src)) continue
    await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(out)
  }
  const isPng = /png/i.test(ext)
  if (width > 1600 || isPng) {
    const base = sharp(src).rotate().resize({ width: 1600, withoutEnlargement: true })
    let best = null
    if (isPng) {
      const palette = await base.clone().png({ palette: true, quality: 85, compressionLevel: 9, effort: 8 }).toBuffer()
      if (width > 1600 || palette.length < st.size) best = palette
      if (width > 1600) {
        const plain = await base.clone().png().toBuffer()
        if (plain.length < palette.length) best = plain
      }
    } else if (width > 1600) {
      best = await base.clone().jpeg({ quality: 82 }).toBuffer()
    }
    if (best) {
      const tmp = `${src}.tmp`
      await writeFile(tmp, best)
      await rename(tmp, src)
      await utimes(src, st.atime, st.mtime)
    }
  }
}
