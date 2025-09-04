"use client"

import { useEffect } from 'react'
import { initializeDeepLinkHandling, handleOAuthDeepLink } from '@/lib/deep-link-handler'
import { isMobileApp } from '@/lib/platform-config'

export function DeepLinkInitializer() {
  useEffect(() => {
    // Only initialize deep link handling in mobile apps
    if (!isMobileApp()) return

    const initialize = async () => {
      try {
        // Set the OAuth deep link handler
        const { setDeepLinkHandler } = await import('@/lib/deep-link-handler')
        setDeepLinkHandler(handleOAuthDeepLink)
        
        // Initialize Capacitor deep link handling
        await initializeDeepLinkHandling()
      } catch (error) {
        console.error('Failed to initialize deep link handling:', error)
      }
    }

    initialize()
  }, [])

  // This component doesn't render anything
  return null
}
