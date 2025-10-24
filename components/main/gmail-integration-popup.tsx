"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Mail, CheckCircle, Loader2, X } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { isMobileApp } from "@/lib/platform-config"
import { MobileOAuthHandler } from "@/components/main/mobile-oauth-handler"

interface GmailIntegrationPopupProps {
  isOpen: boolean
  onClose: () => void
  userId: string
  initialSuccessState?: boolean
}

export function GmailIntegrationPopup({
  isOpen,
  onClose,
  userId,
  initialSuccessState = false,
}: GmailIntegrationPopupProps) {
  const [isConnected, setIsConnected] = useState(initialSuccessState)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [isNavigating, setIsNavigating] = useState(false)
  const [isHiding, setIsHiding] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const checkOAuthSuccess = () => {
      const urlParams = new URLSearchParams(window.location.search)
      if (urlParams.get("success") === "connected") {
        setIsConnected(true)
        // Clean up URL without page reload
        const newUrl = window.location.pathname
        window.history.replaceState({}, "", newUrl)
      }
    }

    if (isOpen) {
      if (initialSuccessState) {
        setIsConnected(true)
      } else {
        checkOAuthSuccess()
      }
    }
  }, [isOpen, initialSuccessState])

  const handleConnectGmail = async () => {
    if (isMobileApp()) {
      return
    }

    try {
      setLoading(true)
      const supabase = createClient()
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        setError("You must be logged in to connect Gmail. Please try again.")
        setLoading(false)
        return
      }

      const currentUrl = window.location.origin + window.location.pathname + "?success=connected"
      const state = new URLSearchParams({
        platform: "web",
        userId: user.id,
        customRedirectUri: currentUrl,
      }).toString()

      const url = `/api/auth/google?state=${encodeURIComponent(state)}`
      window.location.href = url
    } catch (error: any) {
      console.error("Failed to get user for OAuth:", error)
      setError("Failed to start Gmail connection. Please try again.")
      setLoading(false)
    }
  }

  const handleOAuthSuccess = (email: string) => {
    setIsConnected(true)
    setLoading(false)
  }

  const handleOAuthError = (errorMessage: string) => {
    console.error("OAuth error:", errorMessage)
    setError(errorMessage)
    setLoading(false)
  }

  const handleContinueToDashboard = async () => {
    setIsNavigating(true)

    try {
      const supabase = createClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        fetch("/api/extract-emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: user.id,
            days: 30,
          }),
        }).catch((error) => {
          console.error("Error making extract emails request:", error)
        })
      }
    } catch (error) {
      console.error("Error getting user:", error)
    }

    onClose()
    setIsNavigating(false)
  }

  const handleDoNotShowAgain = async () => {
    setIsHiding(true)
    try {
      const { data: existingState, error: fetchError } = await supabase
        .from("user_state")
        .select("user_preferences")
        .eq("user_id", userId)
        .single()

      if (fetchError && fetchError.code !== "PGRST116") {
        console.error("Error fetching user preferences:", fetchError)
        onClose()
        return
      }

      const currentPreferences = existingState?.user_preferences || {}
      const updatedPreferences = {
        ...currentPreferences,
        hideGmailIntegrationPopup: true,
      }

      const { error: upsertError } = await supabase.from("user_state").upsert(
        {
          user_id: userId,
          user_preferences: updatedPreferences,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "user_id",
        },
      )

      if (upsertError) {
        console.error("Error saving user preference:", upsertError)
        onClose()
        return
      }

      onClose()
    } catch (error) {
      console.error("Error in handleDoNotShowAgain:", error)
      onClose()
    } finally {
      setIsHiding(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center relative">
          {!isConnected && (
            <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-8 w-8" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-money-green-100 dark:bg-money-green-900/30 rounded-full">
              <Mail className="h-8 w-8 text-money-green-600" />
            </div>
          </div>
          <CardTitle className="text-xl font-bold text-money-green-600 dark:text-money-green-400">
            {isConnected ? "Gmail Connected!" : "Complete Gmail Integration"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isConnected ? (
            <Alert className="border-green-200 bg-green-50 dark:bg-green-900/30">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700 dark:text-green-300">
                Gmail successfully connected! You can now continue to your dashboard.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              <p className="text-center text-muted-foreground">
                Your Gmail integration is incomplete. Please connect your Gmail account to access all features.
              </p>

              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-money-green-500 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-sm">Automatic Expense Detection</h4>
                    <p className="text-sm text-muted-foreground">
                      Scan emails for purchase receipts and automatically track expenses.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-money-green-500 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-sm">Smart Categorization</h4>
                    <p className="text-sm text-muted-foreground">AI automatically categorizes your expenses.</p>
                  </div>
                </div>
              </div>

              {isMobileApp() ? (
                <div className="space-y-2">
                  <MobileOAuthHandler 
                    onSuccess={handleOAuthSuccess} 
                    onError={handleOAuthError}
                    variant="button"
                    className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Connect Gmail
                  </MobileOAuthHandler>
                  
                  <Button
                    onClick={handleDoNotShowAgain}
                    variant="ghost"
                    className="w-full text-muted-foreground hover:text-foreground"
                    disabled={isHiding}
                  >
                    {isHiding ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving preference...
                      </>
                    ) : (
                      "Do not show again"
                    )}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Button
                    onClick={handleConnectGmail}
                    className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Connecting...
                      </>
                    ) : (
                      <>
                        <Mail className="mr-2 h-4 w-4" />
                        Connect Gmail
                      </>
                    )}
                  </Button>

                  <Button
                    onClick={handleDoNotShowAgain}
                    variant="ghost"
                    className="w-full text-muted-foreground hover:text-foreground"
                    disabled={isHiding}
                  >
                    {isHiding ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving preference...
                      </>
                    ) : (
                      "Do not show again"
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}

          {isConnected && (
            <Button
              onClick={handleContinueToDashboard}
              disabled={isNavigating}
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white disabled:opacity-50"
            >
              {isNavigating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                "Continue to Dashboard"
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
