'use client'

import * as React from 'react'
import Link from 'next/link'

export interface SkipLinkProps {
  className?: string
}

export function SkipLink({ className }: SkipLinkProps) {
  return (
    <a
      href="#main"
      className={`
        sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50
        focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:rounded-md
        focus:font-medium focus:outline-none focus:ring-2 focus:ring-offset-2
        ${className ?? ''}
      `}
    >
      Skip to main content
    </a>
  )
}

export interface SectionProps {
  children: React.ReactNode
  className?: string
  id?: string
  ariaLabel?: string
  background?: 'none' | 'slate'
}

export function Section({
  children,
  className,
  id,
  ariaLabel,
  background = 'none',
}: SectionProps) {
  const bgClasses: Record<string, string> = {
    none: '',
    slate: 'bg-slate-50',
  }

  return (
    <section
      id={id}
      aria-labelledby={ariaLabel ? `${ariaLabel}-heading` : undefined}
      className={`
        relative
        px-4 sm:px-6 lg:px-8
        py-12 sm:py-16 lg:py-20
        ${bgClasses[background]}
        ${className ?? ''}
      `}
    >
      {children}
    </section>
  )
}

export interface SectionHeadingProps {
  children: React.ReactNode
  id: string
  className?: string
  level?: 1 | 2 | 3
}

export function SectionHeading({
  children,
  id,
  className,
  level = 2,
}: SectionHeadingProps) {
  const Tag = level === 1 ? 'h1' : level === 3 ? 'h3' : 'h2'
  return (
    <Tag
      id={id}
      className={`
        text-3xl sm:text-4xl font-bold tracking-tight text-slate-900
        mb-2 ${className ?? ''}
      `}
    >
      {children}
    </Tag>
  )
}

export interface SectionSubheadingProps {
  children: React.ReactNode
  className?: string
}

export function SectionSubheading({ children, className }: SectionSubheadingProps) {
  return (
    <p className={`text-lg text-slate-600 max-w-2xl mb-10 ${className ?? ''}`}>
      {children}
    </p>
  )
}
