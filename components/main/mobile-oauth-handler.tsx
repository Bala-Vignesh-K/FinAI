"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Mail, ExternalLink, CheckCircle, XCircle } from "lucide-react"
import { isMobileApp, getPlatform } from "@/lib/platform-config"
import { createClient } from "@/lib/supabase/client"
import { Capacitor } from "@capacitor/core"
import { AppLauncher } from "@capacitor/app-launcher"

interface MobileOAuthHandlerProps {
  onSuccess?: (email: string) => void
  onError?: (error: string) => void
  variant?: "button" | "card" // New prop to control UI variant
  className?: string // Allow custom styling
  children?: React.ReactNode // Allow custom button content
}

export function MobileOAuthHandler({ onSuccess, onError, variant = "card", className = "", children }: MobileOAuthHandlerProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [errorMessage, setErrorMessage] = useState("")

  const handleOAuth = async () => {
    if (!isMobileApp()) {
      console.error("This component should only be used in mobile apps")
      return
    }

    setIsLoading(true)
    setStatus("loading")
    setErrorMessage("")

    try {
      // Get current user ID from Supabase
      const supabase = createClient()
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        throw new Error("You must be logged in to connect Gmail. Please complete the previous steps first.")
      }

      // Get the current origin for the OAuth URL
      const currentOrigin = window.location.origin
      const platform = getPlatform()

      // Build OAuth URL with platform and user ID parameters
      const oauthUrl = `${currentOrigin}/api/auth/google?platform=${platform}&userId=${user.id}`

      // Determine platform at runtime for browser selection
      const runtimePlatform = Capacitor.getPlatform()
      const isIOS = runtimePlatform === "ios"
      const isAndroid = runtimePlatform === "android"

      // Prevent bootstrap auto-redirect while the user is in OAuth flow
      try {
        sessionStorage.setItem("suppressAutoRedirect", "1")
      } catch {}

      if (isIOS) {
        // iOS: Use AppLauncher to ensure full Safari is used
        await AppLauncher.openUrl({ url: oauthUrl })
        // The deep link back to the app is handled by global listeners in deep-link-handler
      } else if (isAndroid) {
        // Android: Use AppLauncher to ensure system browser (not WebView)
        // This prevents the "disallowed_useragent" error from Google
        await AppLauncher.openUrl({ url: oauthUrl })
        // The deep link back to the app is handled by global listeners in deep-link-handler
      } else {
        // Fallback for other platforms: use Browser plugin
        const { Browser } = await import("@capacitor/browser")

        // Open OAuth in system browser
        await Browser.open({
          url: oauthUrl,
          windowName: "_self",
        })

        // Listen for deep link events when the browser closes
        Browser.addListener("browserFinished", () => {})

        // Also listen for browser page loaded to detect OAuth completion
        ;(Browser as any).addListener("browserPageLoaded", (event: { url: string }) => {
          if (event.url.includes("/api/auth/google/callback")) {
            Browser.close()
          }
        })
      }
    } catch (error: any) {
      console.error("Failed to open OAuth:", error)
      setStatus("error")
      setErrorMessage(error.message || "Failed to open OAuth")
      onError?.(error.message || "Failed to open OAuth")
    } finally {
      setIsLoading(false)
    }
  }

  // Listen for global OAuth deep link events
  useEffect(() => {
    if (!isMobileApp()) return

    const handleOAuthSuccess = (event: CustomEvent) => {
      setStatus("success")
      // Extract email from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const email = url.searchParams.get("email")
        if (email) {
          onSuccess?.(decodeURIComponent(email))
        }
      } catch (error) {
        console.error("Failed to parse OAuth success URL:", error)
        onSuccess?.("user@example.com") // Fallback
      }
    }

    const handleOAuthError = (event: CustomEvent) => {
      setStatus("error")
      // Extract error from the deep link URL
      try {
        const url = new URL(event.detail.url)
        const error = url.searchParams.get("error")
        if (error) {
          setErrorMessage(decodeURIComponent(error))
          onError?.(decodeURIComponent(error))
        }
      } catch (parseError) {
        console.error("Failed to parse OAuth error URL:", parseError)
        setErrorMessage("Unknown error occurred")
        onError?.("Unknown error occurred")
      }
    }

    // Add event listeners for global OAuth events
    window.addEventListener("oauth-success", handleOAuthSuccess as EventListener)
    window.addEventListener("oauth-error", handleOAuthError as EventListener)

    return () => {
      window.removeEventListener("oauth-success", handleOAuthSuccess as EventListener)
      window.removeEventListener("oauth-error", handleOAuthError as EventListener)
    }
  }, [onSuccess, onError])

  if (!isMobileApp()) {
    return null
  }

  // Simple button variant for profile page
  if (variant === "button") {
    return (
      <Button
        onClick={handleOAuth}
        disabled={isLoading}
        className={className}
      >
        {isLoading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
            Connecting...
          </>
        ) : (
          children || (
            <>
              <Mail className="h-4 w-4 mr-2" />
              Connect Gmail
            </>
          )
        )}
      </Button>
    )
  }

  // Card variant for onboarding page (default)
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Connect Gmail Account
        </CardTitle>
        <CardDescription>Connect your Gmail account to automatically import financial emails</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status === "idle" && (
          <Button onClick={handleOAuth} className="w-full" disabled={isLoading}>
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

        {status === "loading" && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Opening Google OAuth in your browser...</p>
            <p className="text-xs text-gray-500 mt-1">Complete the authentication and return to the app</p>
          </div>
        )}

        {status === "success" && (
          <div className="text-center py-4">
            <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm text-green-600 font-medium">Gmail connected successfully!</p>
          </div>
        )}

        {status === "error" && (
          <div className="text-center py-4">
            <XCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-red-600 font-medium">Connection failed</p>
            <p className="text-xs text-red-500 mt-1">{errorMessage}</p>
            <Button onClick={handleOAuth} variant="outline" className="mt-2 bg-transparent">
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
