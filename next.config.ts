import type { NextConfig } from 'next'

// Run Velite alongside `next dev` (rebuilds content on change). The env flag stops a second run when Next reloads this config.
if (process.argv.includes('dev') && !process.env.VELITE_STARTED) {
  process.env.VELITE_STARTED = '1'
  import('velite').then(({ build }) => build({ watch: true, clean: false }))
}

const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  typedRoutes: true,
  images: { unoptimized: true },
  experimental: { inlineCss: true },
}

export default config
