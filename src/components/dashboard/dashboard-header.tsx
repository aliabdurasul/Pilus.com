// Shared page header for dashboard screens: title + optional description.

export interface DashboardHeaderProps {
  title: string
  description?: string
}

export function DashboardHeader({ title, description }: DashboardHeaderProps) {
  return (
    <div className="mb-6 lg:mb-8">
      <h1 className="text-2xl font-bold tracking-tight text-text-primary">{title}</h1>
      {description && (
        <p className="mt-1 text-sm text-text-secondary">{description}</p>
      )}
    </div>
  )
}
