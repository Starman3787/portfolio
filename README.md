# Portfolio

Next.js static export + Velite (content). All content lives in `content/`.

## 1. Run locally

```
npm install
npm run dev      # http://localhost:3000
npm run build    # writes the static site to out/
```

The build fails on invalid frontmatter or an unknown skill tag.

## 2. Add a project

```
content/projects/<slug>/
  index.mdx
  images/            # images used by the page
```

The folder name is the URL: `/projects/<slug>/`.

```yaml
---
title: Quark Logger
summary: One-line description shown on the home page.
start: 2020-03
end: 2023
updated: 2025-01-15
status: ongoing
kind: software
parent: quark-logger
cover: ./images/cover.jpg
tags: [typescript, kubernetes]
links:
  - label: Source
    url: https://github.com/you/repo
draft: false
---
```

- `title`: project name.
- `summary`: one line for the home page.
- `start`: `YYYY` or `YYYY-MM`.
- `end`: same format; omit if not finished.
- `updated`: ISO date (`YYYY-MM-DD`) of the last real update; optional.
- `status`: `ongoing`, `complete`, `paused` or `abandoned`.
- `kind`: `software`, `hardware` or `uni`.
- `parent`: slug of another project; makes this a side project listed under it. Optional.
- `cover`: image for the home-page thumbnail; defaults to the first image in the page body.
- `tags`: skill ids from `content/skills.yml`.
- `links`: list of `label` + `url`.
- `draft`: `true` to hide the project from production builds (default `false`).

## 3. Write a project page

- Put `<Contents />` where the table of contents should appear.
- Chapters are `###` headings, e.g. `### 2020 — First version`. The contents list is built from them, and on the page they become the section headings (`<h2>`) under the page title.
- Images: `![alt text](./images/x.jpg)`. Alt text is required (an image without it fails the build). No captions; explain the image in the paragraph after it.
- Asides are ordinary paragraphs starting with `Aside:`.

### Image and video size

Every image and video is scaled to fit inside the same box, at most 800 px wide and 600 px tall (`MEDIA_MAX_WIDTH` / `MEDIA_MAX_HEIGHT` in `velite.config.ts`). Nothing is cropped or stretched: landscape shots come out 800 px wide, portrait shots 600 px tall. Phone photos are turned the right way up automatically. On narrow screens everything shrinks to the screen width. (Home-page thumbnails are the exception: they fill a uniform 3:2 slot, so their edges can be cropped.)

To make one smaller still, add a title after the path:

- At most 400 px wide: `![alt](./images/x.jpg "width=400")`
- At most half the column: `![alt](./images/x.jpg "width=50%")`
- Centred (default is left-aligned): `![alt](./images/x.jpg "width=400 center")`

`width=<number>` or `width=<number>%` and `center` can be in any order. Any other words in the title are kept as the normal hover title. A bad width (`width=abc`, `width=0`) fails the build and names the file.

Image processing is automatic: the build adds `.webp` copies (800 px and up to 1600 px wide) and shrinks originals to 1600 px max.

### Videos

Same syntax as images, with an `.mp4`, `.webm` or `.mov` file: `![What it shows](./images/clip.mp4)`. Alt text is required (it becomes the video's label). Videos get playback controls and are not converted or shrunk.

- Silent looping clip (autoplays, muted, no controls): `![alt](./images/clip.mp4 "loop")`
- Size and position work as for images: `![alt](./images/clip.mp4 "width=600 center")`
- Limit: 25 MiB per file (Cloudflare Pages); a larger video fails the build. Compress with `ffmpeg -i in.mp4 -vcodec libx264 -crf 28 -preset slow -an out.mp4`.

### Audio

Same syntax again, with an `.mp3`, `.m4a`, `.wav` or `.ogg` file: `![What you hear](./audio/clip.mp3)`. Alt text is required (it becomes the player's label). The folder next to `index.mdx` can have any name.

- Size and position work as for images: `![alt](./audio/clip.mp3 "width=400 center")`. By default the player is 800 px wide, like other media, and shrinks on narrow screens.
- `"loop"` makes it repeat; the controls stay and it never autoplays.
- Limit: 25 MiB per file (Cloudflare Pages); a larger file fails the build. Compress with `ffmpeg -i in.wav -codec:a libmp3lame -b:a 128k out.mp3`.
- The file is not loaded until someone presses play. Audio is never used as the project thumbnail.

## 4. Skills

Edit `content/skills.yml`. Each entry has `id` (slug), `name` and `group` (`Software`, `Infrastructure`, `Hardware` or `Engineering`). A project `tags` entry that is not an `id` here fails the build. A skill links to its projects on the home page once a project uses it.

## 5. CV

Edit `content/cv.yml` (and `content/site.yml` for name, LinkedIn link, location). A project's `project` is its folder name, which its heading links to. The home page's Work list comes from here too. The page prints on one A4 page, so check the PDF is still one page after an edit. To refresh the PDF:

```
npm run build && npm run cv:pdf
git add public/cv.pdf
```

`cv:pdf` needs Playwright's browser (`npx playwright install chromium`) or `CHROME_PATH=/path/to/chrome`. Run it locally, not on Cloudflare; commit `public/cv.pdf`.

## 6. Deploy on Cloudflare Pages

`.github/workflows/deploy.yml` builds and deploys on every push. Pushes to `main` go live; other branches and pull requests get a preview URL (shown in the run summary).

One-time setup:

1. Cloudflare dashboard → My Profile → API Tokens → Create Token → "Create Custom Token" with permission **Account → Cloudflare Pages → Edit**.
2. Copy your **Account ID** (dashboard home, right-hand side).
3. GitHub repo → Settings → Secrets and variables → Actions → add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. Push to `main`. The first run creates the Pages project `jameschrysaphiades` (jameschrysaphiades.pages.dev) if it doesn't exist (change `PROJECT_NAME` in the workflow to rename it).

Custom domain (one-time, after the first successful deploy): `jameschrysaphiades.com` must be a zone in the same Cloudflare account (nameservers pointed at Cloudflare). Then Workers & Pages → `jameschrysaphiades` → Custom domains → Set up a custom domain → `jameschrysaphiades.com` (and again for `www.jameschrysaphiades.com`). Cloudflare adds the DNS records and certificate itself.

Until the secrets exist, the workflow still builds (so broken content is caught) but skips the deploy. Don't also connect the repo through Cloudflare's own Git integration, or every push deploys twice.

`public/_headers` sets the cache and security headers.
