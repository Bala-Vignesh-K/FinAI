"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, Shield, CheckCircle, ArrowLeft, Loader2 } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import Link from "next/link"

export default function GmailIntegrationPage() {
  const [isConnected, setIsConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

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

    // Check for OAuth callback parameters
    const successParam = searchParams.get("success")
    const errorParam = searchParams.get("error")

    if (successParam === "connected") {
      setIsConnected(true)
      setLoading(false)
    } else if (errorParam) {
      setError("Failed to connect Gmail. Please try again.")
      setLoading(false)
    } else {
      checkGmailConnection()
    }
  }, [searchParams, supabase])

  const handleConnectGmail = () => {
    window.location.href = "/api/auth/google"
  }

  const handleContinue = () => {
    router.push("/onboarding/step-4")
  }

  const handleSkip = () => {
    router.push("/onboarding/step-4")
  }

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-money-green-500" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader className="relative text-center">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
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
            ? "Your Gmail account is successfully connected to FinAI."
            : "Connect your Gmail to automatically track expenses from email receipts and get comprehensive financial insights."}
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
            <div className="grid gap-4 text-sm">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-money-green-500 rounded-full mt-2 flex-shrink-0" />
                <div>
                  <p className="font-medium">Automatic Expense Detection</p>
                  <p className="text-muted-foreground">
                    We'll scan your emails for purchase receipts and automatically add them to your expense tracking.
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-money-green-500 rounded-full mt-2 flex-shrink-0" />
                <div>
                  <p className="font-medium">Smart Categorization</p>
                  <p className="text-muted-foreground">
                    Our AI automatically categorizes your expenses so you don't have to manually sort them.
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-money-green-500 rounded-full mt-2 flex-shrink-0" />
                <div>
                  <p className="font-medium">Subscription Tracking</p>
                  <p className="text-muted-foreground">
                    Never miss a subscription renewal. We'll track all your recurring payments automatically.
                  </p>
                </div>
              </div>
            </div>

            <Button
              onClick={handleConnectGmail}
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
            >
              <Mail className="mr-2 h-4 w-4" />
              Connect Gmail Account
            </Button>
          </div>
        )}

        <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
          <div className="flex items-center space-x-1">
            <Shield className="h-3 w-3" />
            <span>Bank-level Security</span>
          </div>
          <div className="flex items-center space-x-1">
            <Mail className="h-3 w-3" />
            <span>Read-only Access</span>
          </div>
        </div>

        <OnboardingStepper currentStep={3} totalSteps={5} />

        <div className="flex gap-3">
          {!isConnected && (
            <Button variant="outline" onClick={handleSkip} className="flex-1 bg-transparent">
              Skip for Now
            </Button>
          )}
          <Button onClick={handleContinue} className="flex-1 bg-money-green-500 hover:bg-money-green-600 text-white">
            Continue
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
