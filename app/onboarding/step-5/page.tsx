"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { useState } from "react"
import { ThemeToggle } from "@/components/theme-toggle-button"

export default function AllSetPage() {
  const router = useRouter()
  const [isNavigating, setIsNavigating] = useState(false)

  const handleGoToMoneyPal = async () => {
    setIsNavigating(true)

    try {
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Make POST request to extract emails via our API route (don't await)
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

    // Mark onboarding as completed
    localStorage.setItem("onboarding_completed", "true")

    // Redirect to MoneyPal with automatic message
    const autoMessage = "Set up my finances"
    const autoId = `onboarding-${Date.now()}`
    router.push(`/moneypal?autoSend=${encodeURIComponent(autoMessage)}&autoId=${autoId}`)
  }

  return (
    <Card className="w-full border-0 bg-transparent shadow-none">
      <CardHeader className="relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-3">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <CardTitle className="text-center text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          You're All Set!
        </CardTitle>
        <CardDescription className="text-center">Your MoneyPal account is ready to use</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-center">
          <div className="w-24 h-24 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center">
            <CheckCircle className="h-12 w-12 text-money-green-600 dark:text-money-green-400" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold text-center">Your account is ready</h3>
            <p className="text-sm text-center text-muted-foreground">
              You've successfully set up your MoneyPal account. You can now start tracking your finances and get
              AI-powered insights.
            </p>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button
          onClick={handleGoToMoneyPal}
          disabled={isNavigating}
          className="w-full bg-money-green-500 hover:bg-money-green-600 text-white disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isNavigating ? "Loading..." : "Talk to MoneyPal"}
        </Button>
      </CardFooter>
    </Card>
  )
}
