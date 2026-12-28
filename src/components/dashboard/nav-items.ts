// Central dashboard navigation config. The sidebar and the mobile bottom nav
// both render from this list, so routes only need to be defined once.

import type { ComponentType } from 'react'
import {
  BarChartIcon,
  BookOpenIcon,
  BuildingIcon,
  HomeIcon,
  ImagesIcon,
  ListChecksIcon,
  MessageSquareIcon,
  SettingsIcon,
  SparklesIcon,
  UserIcon,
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
    label: 'AI Workspace',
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
    href: '/dashboard/library',
    label: 'İçerik Kütüphanesi',
    icon: ImagesIcon,
    match: (path) => path.startsWith('/dashboard/library'),
  },
  {
    href: '/dashboard/performance',
    label: 'Performans',
    icon: BarChartIcon,
    match: (path) => path.startsWith('/dashboard/performance'),
  },
]

// Business management section, below the separator in the sidebar.
// On mobile these stay reachable through the Settings screen.
export const BUSINESS_NAV: NavItem[] = [
  {
    href: '/dashboard/workspace',
    label: 'İşletme Profili',
    icon: BuildingIcon,
    match: (path) => path.startsWith('/dashboard/workspace'),
  },
  {
    href: '/dashboard/catalog',
    label: 'Ürün Kataloğu',
    icon: BookOpenIcon,
    match: (path) => path.startsWith('/dashboard/catalog'),
  },
  {
    href: '/dashboard/settings',
    label: 'Ayarlar',
    icon: SettingsIcon,
    match: (path) => path.startsWith('/dashboard/settings'),
  },
]

// Mobile bottom tab bar (compact labels, 5 items max).
export const MOBILE_NAV: NavItem[] = [
  {
    href: '/dashboard',
    label: 'AI',
    icon: MessageSquareIcon,
    match: (path) => path === '/dashboard',
  },
  {
    href: '/dashboard/tasks',
    label: 'Görevler',
    icon: ListChecksIcon,
    match: (path) => path.startsWith('/dashboard/tasks'),
  },
  {
    href: '/dashboard/library',
    label: 'İçerik',
    icon: ImagesIcon,
    match: (path) => path.startsWith('/dashboard/library'),
  },
  {
    href: '/dashboard/workspace',
    label: 'Profil',
    icon: UserIcon,
    match: (path) => path.startsWith('/dashboard/workspace'),
  },
  {
    href: '/dashboard/settings',
    label: 'Ayarlar',
    icon: SettingsIcon,
    match: (path) => path.startsWith('/dashboard/settings'),
  },
]
