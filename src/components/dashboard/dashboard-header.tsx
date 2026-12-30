// Shared page header for dashboard screens: title + optional description and
// an optional action slot (buttons/links aligned to the right on desktop,
// below the title on mobile).

import * as React from 'react'

export interface DashboardHeaderProps {
  title: string
  description?: string
  /** Optional right-aligned actions (e.g. primary buttons). */
  actions?: React.ReactNode
}

export function DashboardHeader({ title, description, actions }: DashboardHeaderProps) {
  return (
    <div className="mb-6 lg:mb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">{title}</h1>
          {description && (
            <p className="mt-1 text-sm text-text-secondary">{description}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
