import { renderOgImage } from '@/components/ogImage'

// Default share image, emitted as out/og.png.
export const dynamic = 'force-static'
export const GET = () => renderOgImage()
