"use client"

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, ExternalLink, CheckCircle, XCircle } from 'lucide-react'
import { isMobileApp, getPlatform } from '@/lib/platform-config'
import { createClient } from '@/lib/supabase/client'
import { Capacitor } from '@capacitor/core'
import { startAuthSession } from '@/lib/ios-auth-session'
import { handleOAuthDeepLink } from '@/lib/deep-link-handler'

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

      // Get the current origin for the OAuth URL
      const currentOrigin = window.location.origin
      const platform = getPlatform()
      
      // Build OAuth URL with platform and user ID parameters
      const oauthUrl = `${currentOrigin}/api/auth/google?platform=${platform}&userId=${user.id}`

      // Prefer native iOS auth session when the plugin exists (handles simulator misreports too)
      // @ts-ignore - plugin access via Capacitor bridge
      const hasIOSAuthPlugin = !!(window as any)?.Capacitor?.Plugins?.AuthSessionPlugin
      const isIOS = Capacitor.getPlatform() === 'ios' || hasIOSAuthPlugin

      if (isIOS) {
        console.log('Opening OAuth with ASWebAuthenticationSession:', oauthUrl)
        const result = await startAuthSession({
          url: oauthUrl,
          callbackScheme: 'com.moneypal.app',
          preferEphemeral: false
        })
        console.log('Auth session finished with URL:', result.url)
        // Feed the returned URL into the existing deep-link pipeline
        handleOAuthDeepLink(result.url)
      } else {
        // Android (unchanged): open in system browser and listen for callback
        const { Browser } = await import('@capacitor/browser')
        
        console.log('Opening OAuth in system browser:', oauthUrl)
        
        // Open OAuth in system browser
        await Browser.open({
          url: oauthUrl,
          windowName: '_self'
        })

        // Listen for deep link events when the browser closes
        Browser.addListener('browserFinished', () => {
          console.log('Browser closed, deep link should be handled by global handler')
        })

        // Also listen for browser page loaded to detect OAuth completion
        ;(Browser as any).addListener('browserPageLoaded', (event: { url: string }) => {
          console.log('Browser page loaded:', event.url)
          if (event.url.includes('/api/auth/google/callback')) {
            console.log('OAuth callback detected, closing browser to trigger deep link')
            Browser.close()
          }
        })
      }

    } catch (error: any) {
      console.error('Failed to open OAuth:', error)
      setStatus('error')
      setErrorMessage(error.message || 'Failed to open OAuth')
      onError?.(error.message || 'Failed to open OAuth')
    } finally {
      setIsLoading(false)
    }
  }

  // Listen for global OAuth deep link events
  useEffect(() => {
    if (!isMobileApp()) return

    const handleOAuthSuccess = (event: CustomEvent) => {
      console.log('OAuth success event received:', event.detail)
      setStatus('success')
      // Extract email from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const email = url.searchParams.get('email')
        if (email) {
          onSuccess?.(decodeURIComponent(email))
        }
      } catch (error) {
        console.error('Failed to parse OAuth success URL:', error)
        onSuccess?.('user@example.com') // Fallback
      }
    }

    const handleOAuthError = (event: CustomEvent) => {
      console.log('OAuth error event received:', event.detail)
      setStatus('error')
      // Extract error from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const error = url.searchParams.get('error')
        if (error) {
          setErrorMessage(decodeURIComponent(error))
          onError?.(decodeURIComponent(error))
        }
      } catch (parseError) {
        console.error('Failed to parse OAuth error URL:', parseError)
        setErrorMessage('Unknown error occurred')
        onError?.('Unknown error occurred')
      }
    }

    // Add event listeners for global OAuth events
    window.addEventListener('oauth-success', handleOAuthSuccess as EventListener)
    window.addEventListener('oauth-error', handleOAuthError as EventListener)

    return () => {
      window.removeEventListener('oauth-success', handleOAuthSuccess as EventListener)
      window.removeEventListener('oauth-error', handleOAuthError as EventListener)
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
