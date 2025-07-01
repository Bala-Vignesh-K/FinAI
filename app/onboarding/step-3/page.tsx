"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { Mail, CheckCircle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function GmailIntegrationPage() {
  const [isConnected, setIsConnected] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleGmailConnect = async () => {
    setLoading(true)
    try {
      // Redirect to Google OAuth
      window.location.href = "/api/auth/google"
    } catch (error) {
      console.error("Failed to connect Gmail:", error)
      setLoading(false)
    }
  }

  const handleSkip = () => {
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
        <CardTitle className="text-center text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          Connect Your Gmail
        </CardTitle>
        <CardDescription className="text-center">
          {isConnected
            ? "Great! Your Gmail is connected successfully."
            : "Connect your Gmail to automatically track financial emails and transactions"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-center">
          <div className="w-24 h-24 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center">
            {isConnected ? (
              <CheckCircle className="h-12 w-12 text-money-green-600 dark:text-money-green-400" />
            ) : (
              <Mail className="h-12 w-12 text-money-green-600 dark:text-money-green-400" />
            )}
          </div>
        </div>

        {!isConnected ? (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <h3 className="font-semibold">Why connect Gmail?</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Automatically detect bank statements</li>
                <li>• Track transaction confirmations</li>
                <li>• Monitor subscription renewals</li>
                <li>• Get spending insights from receipts</li>
              </ul>
            </div>

            <Button
              onClick={handleGmailConnect}
              disabled={loading}
              className="w-full bg-money-green-500 hover:bg-money-green-600 text-white"
            >
              {loading ? "Connecting..." : "Connect Gmail"}
            </Button>

            <Button onClick={handleSkip} variant="outline" className="w-full bg-transparent">
              Skip for now
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center space-y-2">
              <h3 className="font-semibold text-money-green-600 dark:text-money-green-400">
                Gmail Connected Successfully!
              </h3>
              <p className="text-sm text-muted-foreground">
                We can now help you track your financial emails and provide better insights.
              </p>
            </div>

            <Button onClick={handleContinue} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
              Continue
            </Button>
          </div>
        )}

        <div className="text-xs text-center text-muted-foreground space-y-1">
          <p>🔒 Your data is encrypted and secure</p>
          <p>We only read financial-related emails</p>
        </div>

        <OnboardingStepper currentStep={3} totalSteps={5} />
      </CardContent>
    </Card>
  )
}
