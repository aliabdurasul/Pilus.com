'use client'

import * as React from 'react'

export interface AvatarProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  size?: 'sm' | 'md' | 'lg'
  src?: string
  alt?: string
}

export function Avatar({ className, size = 'md', src, alt, ...props }: AvatarProps) {
  const sizes: Record<string, string> = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
  }

  return (
    <span
      className={[
        'inline-flex items-center justify-center overflow-hidden rounded-full border border-border-default',
        sizes[size],
        className,
      ].filter(Boolean).join(' ')}
    >
      {src ? (
        <img src={src} alt={alt ?? 'Avatar'} className="w-full h-full object-cover" {...props} />
      ) : (
        <span className="text-text-muted text-sm font-medium" aria-hidden="true">
          {alt?.charAt(0) || '?'}
        </span>
      )}
    </span>
  )
}
