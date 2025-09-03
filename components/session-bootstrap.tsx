"use client"

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

/**
 * Minimal bootstrap: On specific entry pages only, if a Supabase session exists
 * and the user has Gmail credentials, redirect to /dashboard. Otherwise do nothing.
 * Whitelisted pages: /onboarding/step-1, /onboarding/step-2, /login
 */
export function SessionBootstrap() {
  const router = useRouter()
  const pathname = usePathname()
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const whitelist = new Set(['/onboarding/step-1', '/onboarding/step-2', '/login'])
    if (!whitelist.has(pathname)) {
      // Do nothing on all other routes to avoid unintended navigation
      return
    }

    const checkAndRedirect = async () => {
      try {
        const supabase = createClient()
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return

        const { data } = await supabase
          .from('user_credentials')
          .select('id')
          .eq('user_id', session.user.id)
          .eq('provider', 'gmail')
          .maybeSingle()

        if (data) {
          router.replace('/dashboard')
        }
      } catch (err) {
        // Fail silently; do not block page load
        console.error('[SessionBootstrap] redirect check failed:', err)
      }
    }

    checkAndRedirect()
  }, [pathname, router])

  return null
}
