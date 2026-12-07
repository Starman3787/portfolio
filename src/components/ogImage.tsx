import { ImageResponse } from 'next/og'
import { site } from '@/lib'

export const ogSize = { width: 1200, height: 630 }

// Default share image: plain white, black text, default font.
export const renderOgImage = () =>
  new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', background: '#fff', color: '#000' }}>
        <div style={{ fontSize: 88, fontWeight: 700 }}>{site.name}</div>
        <div style={{ fontSize: 40, marginTop: 24 }}>Projects, work and CV</div>
      </div>
    ),
    ogSize,
  )
