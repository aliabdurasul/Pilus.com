'use client'

import * as React from 'react'

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'secondary' | 'success' | 'warning' | 'error' | 'info'
  size?: 'sm' | 'md'
}

export function Badge({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const base =
    'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors'

  const variants: Record<string, string> = {
    default: 'border-border-default text-text-muted',
    secondary: 'border-border-default text-text-secondary',
    success: 'border-brand-secondary text-brand-secondary bg-bg-secondary/50',
    warning: 'border-color-warning text-color-warning',
    error: 'border-brand-accent text-brand-accent',
    info: 'border-color-info text-color-info',
  }

  const sizes: Record<string, string> = {
    sm: 'px-1.5 py-0',
    md: 'px-2 py-0.5',
  }

  return (
    <span
      className={[base, variants[variant], sizes[size], className].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </span>
  )
}
