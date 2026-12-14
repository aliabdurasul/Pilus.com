'use client'

import * as React from 'react'

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(
  ({ className, variant = 'primary', children, ...props }, ref) => {
    const base = 'text-slate-900 font-medium transition-colors focus-visible:outline-none focus-visible:underline'
    const variants: Record<string, string> = {
      primary: 'text-blue-600 hover:text-blue-700',
      secondary: 'text-slate-600 hover:text-slate-900',
      ghost: 'text-slate-500 hover:text-slate-900',
    }
    return (
      <a
        ref={ref}
        className={`${base} ${variants[variant]} ${className ?? ''}`}
        {...props}
      >
        {children}
      </a>
    )
  }
)

Link.displayName = 'Link'
