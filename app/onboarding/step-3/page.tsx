"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, CheckCircle2, AlertCircle, Shield, Eye, Database, Clock, ArrowLeft } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"

export default function GmailIntegrationPage() {
  const [isConnecting, setIsConnecting] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  useEffect(() => {
    // Check if user already has Gmail connected
    const checkGmailConnection = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          const { data } = await supabase
            .from("user_credentials")
            .select("*")
            .eq("user_id", user.id)
            .eq("provider", "gmail")
            .single()

          if (data && data.access_token && data.access_token !== "INVALID_TOKEN_NEEDS_REAUTH") {
            setIsConnected(true)
            setSuccess("Gmail already connected! Your credentials are stored with offline access.")
          }
        }
      } catch (error) {
        console.error("Error checking Gmail connection:", error)
      }
    }

    checkGmailConnection()

    // Check for OAuth callback parameters
    const errorParam = searchParams.get("error")
    const successParam = searchParams.get("success")
    const messageParam = searchParams.get("message")

    if (errorParam) {
      switch (errorParam) {
        case "access_denied":
          setError("Gmail access was denied. You can try again or skip for now.")
          break
        case "no_code":
          setError("Authorization failed. Please try connecting again.")
          break
        case "token_exchange_failed":
          setError(
            messageParam ? decodeURIComponent(messageParam) : "Failed to complete Gmail connection. Please try again.",
          )
          break
        case "supabase_not_configured":
          setError("Database not configured. Please contact support.")
          break
        case "not_authenticated":
          setError("Please sign in first before connecting Gmail.")
          break
        default:
          setError("An error occurred during Gmail connection.")
      }
    }

    if (successParam === "connected") {
      setIsConnected(true)
      setSuccess("Gmail connected successfully! Your credentials are stored permanently with offline access.")
    }
  }, [searchParams, supabase])

  const handleGmailConnect = async () => {
    setIsConnecting(true)
    setError("")
    setSuccess("")

    try {
      // Check if Google OAuth is configured
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID

      if (!clientId) {
        throw new Error("Google OAuth is not configured. Please set up your Google Client ID.")
      }

      // Initialize Google OAuth with OFFLINE ACCESS for permanent tokens
      const redirectUri = `${window.location.origin}/api/auth/google/callback`
      const scope = [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/userinfo.email",
      ].join(" ")

      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: scope,
        response_type: "code",
        access_type: "offline", // CRITICAL: This ensures we get a refresh token
        prompt: "consent", // CRITICAL: Forces consent screen to ensure refresh token
        include_granted_scopes: "true",
      })

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`

      console.log("Redirecting to:", authUrl) // Debug log

      // Redirect to Google OAuth
      window.location.href = authUrl
    } catch (error: any) {
      setError(error.message || "Failed to connect to Gmail. Please try again.")
      setIsConnecting(false)
    }
  }

  const handleSkipForNow = () => {
    router.push("/onboarding/step-4")
  }

  const handleContinue = () => {
    router.push("/onboarding/step-4")
  }

  return (
    <Card className="w-full">
      <CardHeader className="relative">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <CardTitle className="text-center text-2xl font-bold">Connect Your Gmail</CardTitle>
        <CardDescription className="text-center">
          Allow FinAI to read your emails to automatically track expenses, bills, and receipts with permanent access.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert className="border-green-200 bg-green-50 dark:bg-green-900/30">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-700 dark:text-green-300">{success}</AlertDescription>
          </Alert>
        )}

        {!isConnected ? (
          <div className="space-y-6">
            {/* Gmail Integration Card */}
            <div className="border rounded-lg p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
              <div className="flex items-center space-x-4 mb-4">
                <div className="p-3 bg-white dark:bg-gray-800 rounded-full shadow-sm">
                  <Mail className="h-8 w-8 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold">Gmail Integration</h3>
                  <p className="text-sm text-muted-foreground">Permanent offline access to your email data</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-start space-x-3">
                  <Eye className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">What we'll read:</p>
                    <p className="text-xs text-muted-foreground">
                      Purchase receipts, subscription bills, transaction confirmations
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Database className="h-4 w-4 text-green-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">What we'll track:</p>
                    <p className="text-xs text-muted-foreground">Expenses, recurring payments, merchant information</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Clock className="h-4 w-4 text-purple-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Permanent access:</p>
                    <p className="text-xs text-muted-foreground">
                      Tokens stored permanently with automatic refresh - no re-authorization needed
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Shield className="h-4 w-4 text-orange-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium">Your privacy:</p>
                    <p className="text-xs text-muted-foreground">Credentials stored securely in encrypted database</p>
                  </div>
                </div>
              </div>

              <Button
                onClick={handleGmailConnect}
                disabled={isConnecting}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isConnecting ? "Connecting to Gmail..." : "Connect Gmail Account (Permanent Access)"}
              </Button>
            </div>

            {/* Benefits Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 border rounded-lg bg-muted/20">
                <h4 className="font-semibold text-sm mb-2">🎯 Automatic Tracking</h4>
                <p className="text-xs text-muted-foreground">
                  No more manual entry. We'll automatically detect and categorize your expenses from email receipts.
                </p>
              </div>
              <div className="p-4 border rounded-lg bg-muted/20">
                <h4 className="font-semibold text-sm mb-2">📊 Complete Picture</h4>
                <p className="text-xs text-muted-foreground">
                  Get insights from all your spending, including online purchases and subscriptions.
                </p>
              </div>
              <div className="p-4 border rounded-lg bg-muted/20">
                <h4 className="font-semibold text-sm mb-2">🔔 Smart Alerts</h4>
                <p className="text-xs text-muted-foreground">
                  Get notified about recurring charges, unusual spending, and upcoming bills.
                </p>
              </div>
              <div className="p-4 border rounded-lg bg-muted/20">
                <h4 className="font-semibold text-sm mb-2">⏰ Never Expires</h4>
                <p className="text-xs text-muted-foreground">
                  One-time setup with permanent access. Tokens automatically refresh in the background.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-4">
            <div className="p-6 border rounded-lg bg-green-50 dark:bg-green-900/20">
              <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-green-800 dark:text-green-200">
                Gmail Connected Successfully!
              </h3>
              <p className="text-sm text-green-600 dark:text-green-300">
                Your credentials are securely stored with permanent offline access. Tokens will refresh automatically.
              </p>
            </div>
          </div>
        )}

        <OnboardingStepper currentStep={3} totalSteps={5} />
      </CardContent>
      <CardFooter className="flex flex-col space-y-3">
        {!isConnected ? (
          <>
            <Button
              onClick={handleSkipForNow}
              variant="outline"
              className="w-full bg-background text-foreground hover:bg-accent"
            >
              Skip for Now
            </Button>
            <p className="text-xs text-center text-muted-foreground">
              You can connect Gmail later in Settings. Manual expense tracking will be available.
            </p>
          </>
        ) : (
          <Button onClick={handleContinue} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
            Continue to Next Step
          </Button>
        )}
      </CardFooter>
    </Card>
  )
}
