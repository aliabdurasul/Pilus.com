'use client'

import * as React from 'react'

export interface SectionProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
  background?: 'none' | 'secondary' | 'tertiary'
  padding?: 'sm' | 'md' | 'lg' | 'xl'
}

export function Section({
  children,
  className,
  background = 'none',
  padding = 'lg',
}: SectionProps) {
  const backgrounds: Record<string, string> = {
    none: '',
    secondary: 'bg-bg-secondary',
    tertiary: 'bg-bg-tertiary',
  }

  const paddings: Record<string, string> = {
    sm: 'py-10 sm:py-12 lg:py-16',
    md: 'py-12 sm:py-16 lg:py-20',
    lg: 'py-16 sm:py-20 lg:py-24',
    xl: 'py-20 sm:py-24 lg:py-32',
  }

  return (
    <section
      className={[
        'relative',
        backgrounds[background],
        paddings[padding],
        className,
      ].filter(Boolean).join(' ')}
      {...(className ? {} : {})}
    >
      {children}
    </section>
  )
}
