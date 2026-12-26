// Central dashboard navigation config. The sidebar and the mobile bottom nav
// both render from this list, so routes only need to be defined once.

import type { ComponentType } from 'react'
import {
  AtSignIcon,
  BookOpenIcon,
  BuildingIcon,
  ListChecksIcon,
  SettingsIcon,
  SparklesIcon,
  type IconProps,
} from './icons'

export type NavItem = {
  href: string
  label: string
  icon: ComponentType<IconProps>
  match: (path: string) => boolean
}

// Primary product navigation (Agent experience).
export const PRIMARY_NAV: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Agent',
    icon: SparklesIcon,
    match: (path) => path === '/dashboard',
  },
  {
    href: '/dashboard/tasks',
    label: 'Görevler',
    icon: ListChecksIcon,
    match: (path) => path.startsWith('/dashboard/tasks'),
  },
  {
    href: '/dashboard/channels',
    label: 'Kanallar',
    icon: AtSignIcon,
    match: (path) => path.startsWith('/dashboard/channels'),
  },
  {
    href: '/dashboard/settings',
    label: 'Ayarlar',
    icon: SettingsIcon,
    match: (path) => path.startsWith('/dashboard/settings'),
  },
]

// Business management section, below the separator in the sidebar.
// On mobile these stay reachable through the Settings screen.
export const BUSINESS_NAV: NavItem[] = [
  {
    href: '/dashboard/workspace',
    label: 'İşletmeler',
    icon: BuildingIcon,
    match: (path) => path.startsWith('/dashboard/workspace'),
  },
  {
    href: '/dashboard/catalog',
    label: 'Katalog',
    icon: BookOpenIcon,
    match: (path) => path.startsWith('/dashboard/catalog'),
  },
]
