"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { useRouter } from "next/navigation"
import { HeroIllustration } from "@/components/onboarding/hero-illustration"

export default function WelcomePage() {
  const router = useRouter()

  const handleGetStarted = () => {
    router.push("/onboarding/step-2")
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          Welcome to FinAI
        </CardTitle>
        <CardDescription className="text-center">Your AI-powered personal finance assistant</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-center">
          <HeroIllustration />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-semibold text-center">Take control of your finances</h3>
            <p className="text-sm text-center text-muted-foreground">
              FinAI helps you track expenses, set budgets, and achieve your financial goals with AI-powered insights.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-sm mb-2">📊 Smart Tracking</h4>
              <p className="text-xs text-muted-foreground">
                Automatically categorize and analyze your spending patterns
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-sm mb-2">🎯 Goal Setting</h4>
              <p className="text-xs text-muted-foreground">
                Create and track financial goals with personalized recommendations
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-sm mb-2">💡 AI Insights</h4>
              <p className="text-xs text-muted-foreground">
                Get personalized insights and recommendations for your finances
              </p>
            </div>
            <div className="p-4 border rounded-lg bg-muted/20">
              <h4 className="font-semibold text-sm mb-2">🔒 Secure & Private</h4>
              <p className="text-xs text-muted-foreground">
                Your financial data is encrypted and never shared with third parties
              </p>
            </div>
          </div>
        </div>

        <OnboardingStepper currentStep={1} totalSteps={5} />
      </CardContent>
      <CardFooter>
        <Button onClick={handleGetStarted} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          Get Started
        </Button>
      </CardFooter>
    </Card>
  )
}
