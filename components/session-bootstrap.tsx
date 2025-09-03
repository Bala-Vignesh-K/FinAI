"use client"

import { useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

/**
 * SessionBootstrap ensures users with an active Supabase session are redirected
 * to the right screen on cold start/app refresh, without skipping onboarding/OAuth.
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

    const setOnboardingCompleteLocal = () => {
      try {
        localStorage.setItem('gmailConnected', '1')
      } catch {}
    }

    const isOnboardingComplete = async (userId: string): Promise<boolean> => {
      // Quick local hint first
      try {
        if (localStorage.getItem('gmailConnected') === '1') return true
      } catch {}

      // Fallback to server check
      try {
        const supabase = createClient()
        const { data } = await supabase
          .from('user_credentials')
          .select('id')
          .eq('user_id', userId)
          .eq('provider', 'gmail')
          .maybeSingle()
        return !!data
      } catch {
        return false
      }
    }

    const bootstrap = async () => {
      if (shouldIgnorePath(pathname)) return
      if (hasSuppressFlag()) return

      const supabase = createClient()
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return

      const complete = await isOnboardingComplete(session.user.id)
      if (complete) {
        if (pathname !== '/dashboard') {
          router.replace('/dashboard')
        }
      } else {
        if (!pathname.startsWith('/onboarding')) {
          router.replace('/onboarding/step-3')
        }
      }
    }

    bootstrap()

    // Keep in sync with auth changes
    const supabase = createClient()
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session) return
      if (hasSuppressFlag()) return
      if (shouldIgnorePath(window.location.pathname)) return
      const complete = await isOnboardingComplete(session.user.id)
      if (complete) {
        if (window.location.pathname !== '/dashboard') router.replace('/dashboard')
      } else {
        if (!window.location.pathname.startsWith('/onboarding')) router.replace('/onboarding/step-3')
      }
    })

    return () => {
      sub.subscription?.unsubscribe()
    }
  }, [pathname, router])

  return null
}
