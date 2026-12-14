'use client'

import * as React from 'react'

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'
}

export function Container({ children, size = 'xl', className, ...props }: ContainerProps) {
  const sizes: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-[1280px]',
    full: 'w-full',
  }

  return (
    <div
      className={[
        'mx-auto px-4 sm:px-6 lg:px-8',
        sizes[size],
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
    </div>
  )
}
