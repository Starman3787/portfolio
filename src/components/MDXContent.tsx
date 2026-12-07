import * as runtime from 'react/jsx-runtime'
import Link from 'next/link'
import type { Route } from 'next'
import type { AnchorHTMLAttributes, ComponentType } from 'react'

// Internal page route: starts with a single "/" and the last path segment has no file extension.
const isRoute = (href?: string) => !!href && /^\/(?!\/)/.test(href) && !/\.[^/.]+\/?$/.test(href.split(/[?#]/)[0])

function A({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return isRoute(href) ? <Link href={href as Route} {...rest} /> : <a href={href} {...rest} />
}

export function MDXContent({ code, components }: { code: string; components?: Record<string, ComponentType> }) {
  const Content = new Function(code)(runtime).default
  return <Content components={{ a: A, ...components }} />
}
