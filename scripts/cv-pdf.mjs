// Usage: npm run build && npm run cv:pdf   (local only; commit the resulting public/cv.pdf)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright'
import { parse } from 'yaml'

const root = 'out'
const site = parse(await readFile('content/site.yml', 'utf8'))
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.txt': 'text/plain', '.ico': 'image/x-icon',
}

const server = createServer(async (req, res) => {
  let path = join(root, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)))
  try {
    if ((await stat(path)).isDirectory()) path = join(path, 'index.html')
    res.writeHead(200, { 'Content-Type': types[extname(path)] ?? 'application/octet-stream' })
    res.end(await readFile(path))
  } catch {
    res.writeHead(404).end('Not found')
  }
})
await new Promise((r) => server.listen(0, r))

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH }) // CHROME_PATH: optional system Chrome
try {
  const page = await browser.newPage()
  await page.goto(`http://localhost:${server.address().port}/cv/`, { waitUntil: 'networkidle' })
  // Links between pages are relative, so point them at the live site instead of this local server.
  await page.evaluate((live) => {
    for (const a of document.querySelectorAll('a[href^="/"]')) a.href = new URL(a.getAttribute('href'), live).href
  }, site.url ?? 'https://jameschrysaphiades.com')
  await page.pdf({ path: 'public/cv.pdf', format: 'A4', preferCSSPageSize: true, printBackground: false })
  console.log('wrote public/cv.pdf')
} finally {
  await browser.close()
  server.close()
}
