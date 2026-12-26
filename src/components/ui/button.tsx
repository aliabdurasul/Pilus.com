'use client'

import * as React from 'react'

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive' | 'success'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  disabled?: boolean
  href?: string
  onClick?: () => void
  children: React.ReactNode
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  href,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center rounded-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-95'

  const variants: Record<string, string> = {
    primary:
      'bg-brand-primary text-white hover:bg-brand-primary-hover active:bg-brand-primary-active shadow-sm',
    secondary:
      'bg-bg-secondary text-text-primary border border-border-default hover:bg-bg-tertiary shadow-sm',
    ghost:
      'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary',
    destructive:
      'bg-brand-accent text-white hover:bg-brand-accent shadow-sm',
    success:
      'bg-brand-secondary text-white hover:bg-brand-secondary-hover shadow-sm',
  }

  const sizes: Record<string, string> = {
    sm: 'h-9 px-3 text-sm max-sm:h-10',
    md: 'h-10 px-4 text-sm max-sm:h-11',
    lg: 'h-11 px-6 text-base max-sm:h-12',
  }

  const handleClick = () => {
    if (href) {
      window.location.href = href
      return
    }
    if (!loading && !disabled) {
      onClick?.()
    }
  }

  return (
    <button
      className={[
        base,
        variants[variant],
        sizes[size],
        className,
        loading && 'opacity-70 cursor-not-allowed',
      ].filter(Boolean).join(' ')}
      disabled={loading || disabled}
      onClick={handleClick}
      aria-disabled={loading || disabled || undefined}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <Spinner size="sm" />
          <span>Yükleniyor...</span>
        </span>
      ) : (
        children
      )}
    </button>
  )
}

function Spinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const sizeClass = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  return (
    <svg
      className={`animate-spin ${sizeClass}`}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      ></circle>
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      ></path>
    </svg>
  )
}
