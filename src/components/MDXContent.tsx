import * as runtime from 'react/jsx-runtime'
import type { ComponentType } from 'react'

export function MDXContent({ code, components }: { code: string; components?: Record<string, ComponentType> }) {
  const Content = new Function(code)(runtime).default
  return <Content components={components} />
}
