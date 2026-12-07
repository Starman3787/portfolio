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
cv: true
draft: false
---
```

- `title`: project name.
- `summary`: one line for the home page and the CV.
- `start`: `YYYY` or `YYYY-MM`.
- `end`: same format; omit if not finished.
- `updated`: ISO date (`YYYY-MM-DD`) of the last real update; optional.
- `status`: `ongoing`, `complete`, `paused` or `abandoned`.
- `kind`: `software`, `hardware` or `uni`.
- `parent`: slug of another project; makes this a side project listed under it. Optional.
- `cover`: image for the home-page thumbnail; defaults to the first image in the page body.
- `tags`: skill ids from `content/skills.yml`.
- `links`: list of `label` + `url`.
- `cv`: `true` to list the project on the CV (default `false`).
- `draft`: `true` to hide the project from production builds (default `false`).

## 3. Write a project page

- Put `<Contents />` where the table of contents should appear.
- Chapters are `###` headings, e.g. `### 2020 — First version`. The contents list is built from them.
- Images: `![alt text](./images/x.jpg)`. No captions; explain the image in the paragraph after it.
- Asides are ordinary paragraphs starting with `Aside:`.

Image processing is automatic: the build adds `.webp` copies (800 px and up to 1600 px wide) and shrinks originals to 1600 px max.

## 4. Skills

Edit `content/skills.yml`. Each entry has `id` (slug), `name` and `group` (`Software`, `Infrastructure`, `Hardware` or `Engineering`). A project `tags` entry that is not an `id` here fails the build. A skill links to its projects on the home page once a project uses it.

## 5. CV

Edit `content/cv.yml` (and `content/site.yml` for name, email, location). Projects with `cv: true` appear on it automatically. To refresh the PDF:

```
npm run build && npm run cv:pdf
git add public/cv.pdf
```

`cv:pdf` needs Playwright's browser (`npx playwright install chromium`) or `CHROME_PATH=/path/to/chrome`. Run it locally, not on Cloudflare; commit `public/cv.pdf`.

## 6. Deploy on Cloudflare Pages

- Framework preset: None
- Build command: `npm run build`
- Build output directory: `out`
- Environment variable: `NODE_VERSION=22`

`public/_headers` sets the cache and security headers.
