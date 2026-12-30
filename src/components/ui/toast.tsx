'use client'

import * as React from 'react'

export interface ToastProps {
  id: string
  type: 'success' | 'error' | 'info' | 'loading'
  title: string
  description?: string
  duration?: number
  action?: { label: string; onClick: () => void }
}

export interface ToastState {
  toasts: ToastProps[]
  add: (toast: Omit<ToastProps, 'id'>) => void
  remove: (id: string) => void
}

const ToastContext = React.createContext<ToastState | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastProps[]>([])

  const add = React.useCallback((toast: Omit<ToastProps, 'id'>) => {
    const id = Math.random().toString(36).slice(2, 9)
    setToasts((prev) => [...prev, { ...toast, id }])
    if (toast.duration !== 0) {
      const timeout = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, toast.duration ?? 4000)
      return () => clearTimeout(timeout)
    }
    return undefined
  }, [])

  const remove = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return (
    <ToastContext.Provider value={{ toasts, add, remove }}>
      {children}
      <ToastList />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}

const TYPE_CONFIG: Record<ToastProps['type'], { bg: string; icon: React.ReactNode }> = {
  success: {
    bg: 'bg-brand-secondary text-white',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    ),
  },
  error: {
    bg: 'bg-brand-accent text-white',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 01-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
    ),
  },
  info: {
    bg: 'bg-color-info text-white',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 01-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
    ),
  },
  loading: {
    bg: 'bg-bg-secondary text-text-primary border border-border-default',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path d="M21 12h-6" />
      </svg>
    ),
  },
}

export function Toast({ id, type, title, description, action }: ToastProps) {
  const { remove } = useToast()!
  const config = TYPE_CONFIG[type]

  return (
    <div
      key={id}
      className={[
        'flex items-start gap-3 rounded-lg border p-4 shadow-lg transition-all duration-300',
        config.bg,
        type === 'loading' ? 'border-border-default' : '',
      ].filter(Boolean).join(' ')}
    >
      <div className="flex-shrink-0 mt-0.5">{config.icon}</div>
      <div className="flex-1">
        <h4 className="text-sm font-bold text-text-primary">{title}</h4>
        {description && (
          <p className="mt-1 text-sm text-text-secondary">{description}</p>
        )}
      </div>
      {action && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            action.onClick()
          }}
          className="mt-1 text-xs text-text-primary hover:underline"
        >
          {action.label}
        </button>
      )}
      <button
        onClick={() => remove(id)}
        className="flex-shrink-0 rounded p-1 text-text-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus"
        aria-label="İptal et"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
        </svg>
      </button>
    </div>
  )
}

function ToastList() {
  const { toasts, remove } = useToast()!

  return (
    <div className="fixed top-4 right-4 z-[1060] flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto w-full max-w-xs">
          <Toast {...toast} />
        </div>
      ))}
    </div>
  )
}
