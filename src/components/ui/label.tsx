'use client'

import * as React from 'react'

export interface LabelProps
  extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
}

export function Label({ className, required, children, ...props }: LabelProps) {
  return (
    <label
      className={[
        'text-text-secondary text-sm font-semibold leading-tight',
        className,
      ].filter(Boolean).join(' ')}
      {...props}
    >
      {children}
      {required && <span className="ml-1 text-brand-accent" aria-label="required">*</span>}
    </label>
  )
}
