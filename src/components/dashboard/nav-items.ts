// Central dashboard navigation config. The sidebar and the mobile bottom nav
// both render from this list, so routes only need to be defined once.
//
// MVP structure: Home, AI Workspace, Tasks and Business are primary; Settings
// lives in the account section. Library/Channels/Performance are NOT in the
// navigation (routes remain functional; Library redirects to Tasks).

import type { ComponentType } from 'react'
import {
  BuildingIcon,
  HomeIcon,
  ListChecksIcon,
  MessageSquareIcon,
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

// Primary product navigation. AI Workspace keeps the /dashboard route so
// existing deep links and bookmarks keep working.
export const PRIMARY_NAV: NavItem[] = [
  {
    href: '/home',
    label: 'Home',
    icon: HomeIcon,
    match: (path) => path === '/home',
  },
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
    // /dashboard/business currently redirects to the existing workspace
    // screens until the merged Business screen ships.
    href: '/dashboard/business',
    label: 'İşletme',
    icon: BuildingIcon,
    match: (path) =>
      path.startsWith('/dashboard/business') ||
      path.startsWith('/dashboard/workspace') ||
      path.startsWith('/dashboard/catalog'),
  },
]

// Account section in the sidebar (and the 5th mobile tab).
export const ACCOUNT_NAV: NavItem[] = [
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
    href: '/home',
    label: 'Home',
    icon: HomeIcon,
    match: (path) => path === '/home',
  },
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
    href: '/dashboard/business',
    label: 'İşletme',
    icon: BuildingIcon,
    match: (path) =>
      path.startsWith('/dashboard/business') ||
      path.startsWith('/dashboard/workspace') ||
      path.startsWith('/dashboard/catalog'),
  },
  {
    href: '/dashboard/settings',
    label: 'Ayarlar',
    icon: SettingsIcon,
    match: (path) => path.startsWith('/dashboard/settings'),
  },
]
