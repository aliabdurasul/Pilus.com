'use client'

import * as React from 'react'

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circle' | 'rect'
  className?: string
}

export function Skeleton({ variant = 'text', className, ...props }: SkeletonProps) {
  const variants: Record<string, string> = {
    text: 'h-4 w-full rounded-md',
    circle: 'h-8 w-8 rounded-full',
    rect: 'h-32 w-full rounded-lg',
  }

  return (
    <div
      className={[
        'animate-pulse-slow bg-bg-tertiary rounded',
        variants[variant],
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    />
  )
}
