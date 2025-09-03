"use client"

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

/**
 * SessionBootstrap ensures users with an active Supabase session are redirected
 * to the dashboard on cold start/app refresh when onboarding is complete.
 * It never redirects into onboarding automatically.
 */
export function SessionBootstrap() {
  const router = useRouter()
  const pathname = usePathname()
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const shouldIgnorePath = (path: string): boolean => {
      // Never auto-redirect inside onboarding or OAuth redirect screens
      return path.startsWith('/onboarding') || path.startsWith('/oauth-redirect')
    }

    const hasSuppressFlag = (): boolean => {
      try {
        return sessionStorage.getItem('suppressAutoRedirect') === '1'
      } catch {
        return false
      }
    }

    const isOnboardingComplete = async (userId: string): Promise<boolean> => {
      try {
        if (localStorage.getItem('gmailConnected') === '1') {
          console.log('[SessionBootstrap] gmailConnected flag present -> complete')
          return true
        }
      } catch {}

      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('user_credentials')
          .select('id')
          .eq('user_id', userId)
          .eq('provider', 'gmail')
          .maybeSingle()
        if (error) {
          console.warn('[SessionBootstrap] user_credentials check error:', error)
        } else {
          console.log('[SessionBootstrap] user_credentials check data:', data)
        }
        return !!data
      } catch (e) {
        console.warn('[SessionBootstrap] user_credentials check threw:', e)
        return false
      }
    }

    const bootstrap = async () => {
      console.log('[SessionBootstrap] start', { pathname })
      if (shouldIgnorePath(pathname)) {
        console.log('[SessionBootstrap] ignore path, skipping')
        return
      }
      if (hasSuppressFlag()) {
        console.log('[SessionBootstrap] suppressAutoRedirect=1, skipping')
        return
      }

      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      console.log('[SessionBootstrap] session?', !!session)
      if (!session) return

      const complete = await isOnboardingComplete(session.user.id)
      console.log('[SessionBootstrap] complete?', complete)
      if (complete && pathname !== '/dashboard') {
        console.log('[SessionBootstrap] redirect -> /dashboard')
        router.replace('/dashboard')
      }
    }

    bootstrap()

    // Keep in sync with auth changes
    const supabase = createClient()
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      console.log('[SessionBootstrap] auth change event, session?', !!session)
      if (!session) return
      if (hasSuppressFlag()) {
        console.log('[SessionBootstrap] suppressAutoRedirect=1 on auth change, skipping')
        return
      }
      if (shouldIgnorePath(window.location.pathname)) {
        console.log('[SessionBootstrap] ignore current path on auth change, skipping')
        return
      }
      const complete = await isOnboardingComplete(session.user.id)
      console.log('[SessionBootstrap] auth change complete?', complete)
      if (complete && window.location.pathname !== '/dashboard') {
        console.log('[SessionBootstrap] auth change redirect -> /dashboard')
        router.replace('/dashboard')
      }
    })

    return () => {
      sub.subscription?.unsubscribe()
    }
  }, [pathname, router])

  return null
}
