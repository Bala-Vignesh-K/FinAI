"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { useRouter } from "next/navigation"
import { HeroIllustration } from "@/components/onboarding/hero-illustration"
import Link from "next/link"

export default function WelcomePage() {
  const router = useRouter()

  const handleGetStarted = () => {
    router.push("/onboarding/step-2")
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3 sm:pb-6">
        <CardTitle className="text-center text-xl sm:text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          Welcome to MoneyPal
        </CardTitle>
        <CardDescription className="text-center text-sm sm:text-base">
          Your AI-powered personal finance assistant
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 sm:space-y-4 px-4 sm:px-6">
        <div className="flex justify-center py-1 sm:py-2">
          <div className="scale-75 sm:scale-100">
            <HeroIllustration />
          </div>
        </div>

        <div className="space-y-2 sm:space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="p-3 sm:p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-2">📊 Smart Tracking</h4>
              <p className="text-xs text-muted-foreground">Auto-categorize expenses</p>
            </div>
            <div className="p-3 sm:p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-2">🎯 Goal Setting</h4>
              <p className="text-xs text-muted-foreground">Track financial goals</p>
            </div>
            <div className="p-3 sm:p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-2">💡 AI Insights</h4>
              <p className="text-xs text-muted-foreground">Get personalized recommendations</p>
            </div>
            <div className="p-3 sm:p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-xs sm:text-sm mb-1 sm:mb-2">🔒 Secure</h4>
              <p className="text-xs text-muted-foreground">Your data is encrypted and private</p>
            </div>
          </div>
        </div>

        <div className="pt-3 sm:pt-4">
          <OnboardingStepper currentStep={1} totalSteps={5} />
        </div>
      </CardContent>
      <CardFooter className="pt-1 sm:pt-2">
        <div className="w-full space-y-3">
          <Button onClick={handleGetStarted} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
            Get Started
          </Button>
          <div className="text-center">
            <Link href="/privacy-policy" className="text-xs text-muted-foreground hover:text-foreground underline">
              Privacy Policy
            </Link>
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}
