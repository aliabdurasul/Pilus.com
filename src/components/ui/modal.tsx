'use client'

import * as React from 'react'
import { Button } from './button'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  size?: 'sm' | 'md' | 'lg' | 'full'
  children?: React.ReactNode
  footer?: React.ReactNode
  closeLabel?: string
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  closeLabel = 'Kapat',
}: ModalProps) {
  if (!open) return null

  const sizes: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    full: 'max-w-[90vw]',
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-describedby={description ? 'modal-description' : undefined}
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4 sm:p-6 lg:p-8">
          <div
            className={[
              'relative w-full bg-bg-secondary rounded-xl border border-border-default shadow-xl',
              sizes[size],
            ].filter(Boolean).join(' ')}
          >
            <div className="flex items-start justify-between p-6 sm:p-8">
              <div className="space-y-1">
                {title && (
                  <h2
                    id="modal-title"
                    className="text-lg font-bold text-text-primary leading-tight"
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p id="modal-description" className="text-sm text-text-muted leading-relaxed">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-md p-2 text-text-muted hover:text-text-primary hover:bg-bg-tertiary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                aria-label={closeLabel}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
            <div className="bg-bg-tertiary px-6 py-4 sm:px-8 sm:py-5 rounded-b-xl border-t border-border-default">
              {children}
            </div>
            {footer && (
              <div className="bg-bg-tertiary px-6 py-4 sm:px-8 sm:py-5 rounded-b-xl border-t border-border-default flex justify-end gap-3">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
