"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, CheckCircle, Loader2 } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { isMobileApp } from "@/lib/platform-config"
import { MobileOAuthHandler } from "@/components/main/mobile-oauth-handler"
import { ThemeToggle } from "@/components/theme-toggle-button"

export default function GmailIntegrationPage() {
  const [isConnected, setIsConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showPopup, setShowPopup] = useState(false)
  const [countdown, setCountdown] = useState(3)
  const [videoCompleted, setVideoCompleted] = useState(false)
  const [canClose, setCanClose] = useState(false)
  const [showGotItPopup, setShowGotItPopup] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0)
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const features = ["Automatic Expense Detection", "Smart Spend Categories", "Subscription & bills Tracking"]

  useEffect(() => {
    if (!isConnected) {
      const interval = setInterval(() => {
        setCurrentFeatureIndex((prev) => (prev + 1) % features.length)
      }, 2000)
      return () => clearInterval(interval)
    }
  }, [isConnected, features.length])

  useEffect(() => {
    const checkAuthentication = async () => {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          console.error("User not authenticated, redirecting to step 2")
          router.push("/onboarding/step-2")
          return
        }

        setIsAuthenticated(true)
      } catch (error) {
        console.error("Failed to check authentication:", error)
        router.push("/onboarding/step-2")
        return
      }
    }

    checkAuthentication()
  }, [supabase, router])

  useEffect(() => {
    const checkGmailConnection = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          const { data: credentials } = await supabase
            .from("user_credentials")
            .select("*")
            .eq("user_id", user.id)
            .eq("provider", "gmail")
            .single()

          if (credentials && credentials.access_token && credentials.access_token !== "INVALID_TOKEN_NEEDS_REAUTH") {
            setIsConnected(true)
          }
        }
      } catch (error) {
        console.error("Error checking Gmail connection:", error)
      } finally {
        setLoading(false)
      }
    }

    // Only check Gmail connection if user is authenticated
    if (isAuthenticated) {
      // Check for OAuth callback parameters
      const successParam = searchParams.get("success")
      const errorParam = searchParams.get("error")
      const errorMessage = searchParams.get("message")

      if (successParam === "connected") {
        setIsConnected(true)
        setLoading(false)
      } else if (errorParam) {
        const specificError = errorMessage
          ? decodeURIComponent(errorMessage)
          : "Failed to connect Gmail. Please try again."
        setError(specificError)
        setLoading(false)
      } else {
        checkGmailConnection()
      }
    }
  }, [searchParams, supabase, isAuthenticated])

  // Show popup when page loads
  useEffect(() => {
    if (!loading && !isConnected) {
      setShowPopup(true)
    }
  }, [loading, isConnected])

  // Countdown timer
  useEffect(() => {
    if (showPopup && countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1)
      }, 1000)
      return () => clearTimeout(timer)
    }
  }, [showPopup, countdown])

  // Video completion timer (3 seconds to match GIF duration)
  useEffect(() => {
    if (showPopup && countdown === 0) {
      const videoTimer = setTimeout(() => {
        setVideoCompleted(true)
        setCanClose(true)
        setShowGotItPopup(true)
      }, 3000) // 3 seconds for first play
      return () => clearTimeout(videoTimer)
    }
  }, [showPopup, countdown])

  const handleConnectGmail = async () => {
    // Use proper platform detection
    if (isMobileApp()) {
      // For mobile, the MobileOAuthHandler will handle this
      return
    }

    // Web platform - get current user and redirect with userId
    try {
      const supabase = createClient()
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError || !user) {
        setError("You must be logged in to connect Gmail. Please complete the previous steps first.")
        return
      }

      // Redirect with userId parameter for consistency
      const url = `/api/auth/google?platform=web&userId=${user.id}`
      window.location.href = url
    } catch (error: any) {
      console.error("Failed to get user for OAuth:", error)
      setError("Failed to start Gmail connection. Please try again.")
    }
  }

  const handleOAuthSuccess = (email: string) => {
    console.log("OAuth successful for email:", email)
    setIsConnected(true)
    setLoading(false)
  }

  const handleOAuthError = (errorMessage: string) => {
    console.error("OAuth error:", errorMessage)
    setError(errorMessage)
    setLoading(false)
  }

  const handleContinue = () => {
    router.push("/onboarding/step-5")
  }

  const handleClosePopup = () => {
    setShowPopup(false)
    setShowGotItPopup(false)
  }

  if (loading || !isAuthenticated) {
    return (
      <Card className="w-full border-0 bg-transparent shadow-none">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
          <span className="ml-2 text-sm text-gray-600">
            {!isAuthenticated ? "Checking authentication..." : "Loading..."}
          </span>
        </CardContent>
      </Card>
    )
  }

  return (
    <>
      <Card className="w-full border-0 bg-transparent shadow-none">
        <CardHeader className="text-center relative">
          <div className="absolute top-4 right-4">
            <ThemeToggle />
          </div>
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-money-green-100 dark:bg-money-green-900/30 rounded-full">
              <Mail className="h-8 w-8 text-money-green-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-money-green-600 dark:text-money-green-400">
            {isConnected ? "Gmail Connected!" : "Connect Your Gmail"}
          </CardTitle>
          <CardDescription>
            {isConnected
              ? "Your Gmail account is successfully connected to MoneyPal."
              : "Connect the Gmail account that receives your bank alerts to auto track expenses"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {isConnected ? (
            <Alert className="border-green-200 bg-green-50 dark:bg-green-900/30">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700 dark:text-green-300">
                Gmail successfully connected! You can now continue with the setup.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-center py-2">
                <div className="relative h-8 w-full max-w-xs overflow-hidden rounded-lg bg-gradient-to-r from-money-green-500/10 via-money-green-400/20 to-money-green-500/10 border border-money-green-200/30 dark:border-money-green-700/30">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse" />
                  <div className="flex items-center justify-center h-full px-2">
                    <div className="text-center">
                      <p className="font-semibold text-money-green-700 dark:text-money-green-300 text-xs transition-all duration-500 ease-in-out">
                        {features[currentFeatureIndex]}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Use MobileOAuthHandler for mobile, regular button for web */}
              {isMobileApp() ? (
                <MobileOAuthHandler onSuccess={handleOAuthSuccess} onError={handleOAuthError} />
              ) : (
                <Button
                  onClick={handleConnectGmail}
                  className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Connect Gmail
                </Button>
              )}
            </div>
          )}

          <OnboardingStepper currentStep={3} totalSteps={4} />

          {isConnected && (
            <Button onClick={handleContinue} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
              Continue
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Gmail Permission Guide Popup */}
      {showPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-sm mx-auto max-h-[80vh] flex flex-col">
            {/* Floating title */}
            <div className="flex-shrink-0 bg-gradient-to-b from-black/70 to-transparent p-4 rounded-t-2xl">
              <div className="flex items-center justify-center">
                <h3 className="text-white text-base font-bold text-center">
                  Please check these boxes for Gmail Connection
                </h3>
              </div>
            </div>

            {/* Video container */}
            <div className="flex-1 rounded-b-2xl overflow-hidden bg-white dark:bg-gray-900 shadow-2xl min-h-0 flex items-center justify-center">
              <img
                src="/gmail-permission-guide-new.gif"
                alt="Gmail Permission Guide"
                className="w-full h-auto object-contain"
              />
            </div>
          </div>

          {/* "Got it!" popup that appears after 6 seconds */}
          {showGotItPopup && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="bg-gradient-to-br from-white via-gray-50 to-white dark:from-gray-800 dark:via-gray-700 dark:to-gray-800 rounded-2xl p-8 shadow-2xl border border-gray-200/50 dark:border-gray-600/50 backdrop-blur-sm max-w-xs w-full mx-4">
                <Button
                  onClick={handleClosePopup}
                  className="w-full bg-gradient-to-r from-money-green-500 to-money-green-600 hover:from-money-green-600 hover:to-money-green-700 text-white rounded-xl px-10 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200 border-0"
                >
                  Got it!
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}
