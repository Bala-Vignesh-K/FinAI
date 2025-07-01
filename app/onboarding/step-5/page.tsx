"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { CheckCircle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"

export default function AllSetPage() {
  const router = useRouter()

  const handleGoToDashboard = async () => {
    try {
      const supabase = createClient()

      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Get user profile to get the user_id
        const { data: profile } = await supabase.from("user_profiles").select("user_id").eq("user_id", user.id).single()

        if (profile) {
          // Make POST request to extract emails (don't await)
          fetch(`https://finapp-j49d.onrender.com/extract_emails/${profile.user_id}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              user_id: profile.user_id,
              days: 2,
            }),
          }).catch((error) => {
            console.error("Error making extract emails request:", error)
          })
        }
      }
    } catch (error) {
      console.error("Error getting user profile:", error)
    }

    router.push("/onboarding/processing")
  }

  return (
    <Card className="w-full">
      <CardHeader className="relative">
        <Button asChild variant="ghost" size="icon" className="absolute top-4 left-4 h-8 w-8">
          <Link href="/onboarding/step-4">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <CardTitle className="text-center text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          You're All Set!
        </CardTitle>
        <CardDescription className="text-center">Your FinAI account is ready to use</CardDescription>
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
              You've successfully set up your FinAI account. You can now start tracking your finances and get AI-powered
              insights.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-sm mb-2">What's Next?</h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Explore your personalized dashboard</li>
                <li>• Set up your first financial goal</li>
                <li>• Connect additional accounts (optional)</li>
                <li>• Ask FinAI for financial insights</li>
              </ul>
            </div>
          </div>
        </div>

        <OnboardingStepper currentStep={5} totalSteps={5} />
      </CardContent>
      <CardFooter>
        <Button onClick={handleGoToDashboard} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          Go to Dashboard
        </Button>
      </CardFooter>
    </Card>
  )
}
