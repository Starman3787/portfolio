// Usage: node scripts/images.mjs out/static
// For each .jpg/.jpeg/.png: writes <name>.webp (max 1600 wide) and <name>-800.webp (only if wider than 800),
// then downscales the original in place to max 1600 wide. Outputs newer than their source are skipped.
import { readdir, rename, stat } from 'node:fs/promises'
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
  const { width } = await sharp(src).metadata()
  const outputs = [[join(d, `${name}.webp`), Math.min(width, 1600)]]
  if (width > 800) outputs.push([join(d, `${name}-800.webp`), 800])

  // WebP first (from the untouched original), then shrink the original.
  for (const [out, w] of outputs) {
    if (await newer(out, src)) continue
    await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(out)
  }
  if (width > 1600) {
    const tmp = `${src}.tmp`
    const img = sharp(src).resize({ width: 1600 })
    await (/png/i.test(ext) ? img.png() : img.jpeg({ quality: 82 })).toFile(tmp)
    await rename(tmp, src)
  }
}
