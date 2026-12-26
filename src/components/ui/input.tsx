'use client'

import * as React from 'react'
import { Label } from './label'

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
  required?: boolean
}

export function Input({
  className,
  label,
  error,
  hint,
  required,
  id,
  ...props
}: InputProps) {
  const inputId = id || `input-${Math.random().toString(36).slice(2, 9)}`
  return (
    <div className="space-y-1 w-full">
      {label && (
        <Label htmlFor={inputId} required={required}>
          {label}
        </Label>
      )}
      <input
        id={inputId}
        className={[
          'w-full rounded-md border border-border-default bg-bg-primary text-text-primary h-10 px-3 text-sm max-sm:h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:border-transparent',
          error && 'border-brand-accent focus-visible:ring-brand-accent',
          className,
        ].filter(Boolean).join(' ')}
        {...props}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-color-error-strong" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
