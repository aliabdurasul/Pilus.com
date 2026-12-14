'use client'

import * as React from 'react'

export interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: 'horizontal' | 'vertical'
  decorative?: boolean
}

export function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  ...props
}: SeparatorProps) {
  return (
    <hr
      className={[
        'border-t border-border-default my-4',
        orientation === 'vertical' && 'border-t-0 border-l mx-4 my-0',
        className,
      ].filter(Boolean).join(' ')}
      aria-hidden={decorative ? 'true' : undefined}
      {...props}
    />
  )
}
