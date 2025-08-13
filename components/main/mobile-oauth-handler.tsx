"use client"

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, ExternalLink, CheckCircle, XCircle } from 'lucide-react'
import { isMobileApp, getPlatform } from '@/lib/platform-config'
import { createClient } from '@/lib/supabase/client'

interface MobileOAuthHandlerProps {
  onSuccess?: (email: string) => void
  onError?: (error: string) => void
}

export function MobileOAuthHandler({ onSuccess, onError }: MobileOAuthHandlerProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleOAuth = async () => {
    if (!isMobileApp()) {
      console.error('This component should only be used in mobile apps')
      return
    }

    setIsLoading(true)
    setStatus('loading')
    setErrorMessage('')

    try {
      // Get current user ID from Supabase
      const supabase = createClient()
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      
      if (userError || !user) {
        throw new Error('You must be logged in to connect Gmail. Please complete the previous steps first.')
      }

      // Import Capacitor Browser dynamically
      const { Browser } = await import('@capacitor/browser')
      
      // Get the current origin for the OAuth URL
      const currentOrigin = window.location.origin
      const platform = getPlatform()
      
      // Build OAuth URL with platform and user ID parameters
      const oauthUrl = `${currentOrigin}/api/auth/google?platform=${platform}&userId=${user.id}`
      
      console.log('Opening OAuth in system browser:', oauthUrl)
      
      // Open OAuth in system browser
      await Browser.open({
        url: oauthUrl,
        windowName: '_self'
      })

      // Listen for deep link events when the browser closes
      Browser.addListener('browserFinished', () => {
        console.log('Browser closed, checking for deep link result...')
        // The deep link should have been handled by the app's intent filters
        // We'll check the result when the component re-mounts or via a callback
      })

    } catch (error: any) {
      console.error('Failed to open OAuth:', error)
      setStatus('error')
      setErrorMessage(error.message || 'Failed to open OAuth')
      onError?.(error.message || 'Failed to open OAuth')
    } finally {
      setIsLoading(false)
    }
  }

  // Listen for deep link events
  useEffect(() => {
    if (!isMobileApp()) return

    const handleDeepLink = (event: any) => {
      console.log('Deep link received:', event)
      console.log('Deep link URL:', event.url)
      
      // Handle success deep link
      if (event.url?.includes('oauth-success')) {
        console.log('Processing oauth-success deep link')
        
        // Parse the deep link URL
        const url = new URL(event.url)
        const success = url.searchParams.get('success')
        const email = url.searchParams.get('email')
        
        console.log('Deep link parameters:', { success, email })
        
        if (success === 'connected' && email) {
          console.log('OAuth success confirmed, calling onSuccess')
          setStatus('success')
          onSuccess?.(email)
        } else {
          console.log('OAuth success parameters incomplete:', { success, email })
        }
      }
      
      // Handle error deep link
      if (event.url?.includes('oauth-error')) {
        console.log('Processing oauth-error deep link')
        
        const url = new URL(event.url)
        const error = url.searchParams.get('error')
        
        console.log('Deep link error parameter:', error)
        
        if (error) {
          console.log('OAuth error confirmed, calling onError')
          setStatus('error')
          setErrorMessage(decodeURIComponent(error))
          onError?.(error)
        }
      }
    }

    // Use Capacitor App plugin to listen for deep links and app resume events
    const setupAppListeners = async () => {
      try {
        const { App } = await import('@capacitor/app')
        
        // Listen for appUrlOpen (the correct Capacitor event for deep links)
        App.addListener('appUrlOpen', (event) => {
          console.log('appUrlOpen event received:', event)
          
          // Only handle OAuth deep links, ignore others
          if (event.url.includes('oauth-success') || event.url.includes('oauth-error')) {
            console.log('OAuth deep link detected, processing...')
            handleDeepLink(event)
          } else {
            console.log('Non-OAuth deep link ignored:', event.url)
            // Do nothing - let other parts of the app handle it
          }
        })
        
        // Listen for app resume (when returning from OAuth) as a fallback
        App.addListener('resume', () => {
          console.log('App resumed, checking for deep link result...')
          // Check if we have deep link data in the current URL
          if (window.location.href.includes('oauth-success') || window.location.href.includes('oauth-error')) {
            handleDeepLink({ url: window.location.href })
          }
        })
        
        // Also check if we're returning from OAuth (URL might have parameters)
        if (window.location.href.includes('oauth-success') || window.location.href.includes('oauth-error')) {
          console.log('Found OAuth result in URL on mount:', window.location.href)
          handleDeepLink({ url: window.location.href })
        }
      } catch (error) {
        console.error('Failed to setup app listeners:', error)
        // Fallback: check URL on mount
        if (window.location.href.includes('oauth-success') || window.location.href.includes('oauth-error')) {
          handleDeepLink({ url: window.location.href })
        }
      }
    }

    setupAppListeners()

    return () => {
      // No need to remove window event listener since we're not using it anymore
    }
  }, [onSuccess, onError])

  if (!isMobileApp()) {
    return null
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Connect Gmail Account
        </CardTitle>
        <CardDescription>
          Connect your Gmail account to automatically import financial emails
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === 'idle' && (
          <Button 
            onClick={handleOAuth} 
            className="w-full"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                Connecting...
              </>
            ) : (
              <>
                <ExternalLink className="h-4 w-4 mr-2" />
                Connect with Google
              </>
            )}
          </Button>
        )}

        {status === 'loading' && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2" />
            <p className="text-sm text-gray-600">
              Opening Google OAuth in your browser...
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Complete the authentication and return to the app
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="text-center py-4">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-green-600 font-medium">
              Gmail connected successfully!
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center py-4">
            <XCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-red-600 font-medium">
              Connection failed
            </p>
            <p className="text-xs text-red-500 mt-1">
              {errorMessage}
            </p>
            <Button 
              onClick={handleOAuth} 
              variant="outline" 
              className="mt-2"
            >
              Try Again
            </Button>
          </div>
        )}

        <div className="text-xs text-gray-500 text-center">
          <p>This will open Google OAuth in your system browser</p>
          <p>After authentication, you'll be redirected back to the app</p>
        </div>
      </CardContent>
    </Card>
  )
}
