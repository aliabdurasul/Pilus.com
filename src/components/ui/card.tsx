'use client'

import * as React from 'react'

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'interactive'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  onClick?: () => void
  children: React.ReactNode
}

export function Card({
  className,
  variant = 'default',
  padding = 'md',
  children,
  onClick,
  ...props
}: CardProps) {
  const base =
    'rounded-xl border border-border-default transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'

  const variants: Record<string, string> = {
    default: 'bg-white',
    elevated: 'bg-white shadow-md',
    interactive: 'bg-white hover:border-border-focus hover:shadow-sm cursor-pointer',
  }

  const paddings: Record<string, string> = {
    none: '',
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
  }

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      className={[
        base,
        variants[variant],
        paddings[padding],
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}
