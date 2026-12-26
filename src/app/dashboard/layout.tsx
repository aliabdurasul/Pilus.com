'use client'

// Shared dashboard shell: 240px desktop sidebar + mobile top header and
// bottom tab bar. Logout redirects are centralized here via onAuthStateChange;
// individual pages never handle session expiry themselves.

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase/client'
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar'
import { DashboardMobileNav } from '@/components/dashboard/dashboard-mobile-nav'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()

  React.useEffect(() => {
    // Session expiry / logout from any dashboard page → back to login.
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        router.push('/login')
      }
    })

    return () => {
      authListener.subscription.unsubscribe()
    }
  }, [router])

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary">
      <DashboardSidebar />
      <DashboardMobileNav />

      {/* Mobile: extra bottom padding so the fixed tab bar never covers content. */}
      <div className="pb-24 md:pb-0 md:pl-60">
        {children}
      </div>
    </div>
  )
}
