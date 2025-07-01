"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { CheckCircle, Sparkles, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import Link from "next/link"

export default function AllSetPage() {
  const router = useRouter()

  const handleGetStarted = () => {
    router.push("/dashboard")
  }

  const handleGoBack = () => {
    router.push("/onboarding/step-4")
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
        <CardDescription className="text-center">
          Welcome to FinAI! Your intelligent financial companion is ready to help you manage your money better.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex justify-center">
          <div className="relative">
            <div className="w-24 h-24 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-money-green-600 dark:text-money-green-400" />
            </div>
            <div className="absolute -top-2 -right-2">
              <Sparkles className="h-6 w-6 text-yellow-500" />
            </div>
          </div>
        </div>

        <div className="text-center space-y-4">
          <h3 className="text-xl font-semibold">Ready to Transform Your Finances?</h3>
          <div className="grid grid-cols-1 gap-4 text-sm">
            <div className="p-4 bg-money-green-50 dark:bg-money-green-950 rounded-lg">
              <div className="font-medium text-money-green-700 dark:text-money-green-300">📊 Smart Dashboard</div>
              <div className="text-muted-foreground">Get insights into your spending patterns and financial health</div>
            </div>
            <div className="p-4 bg-money-green-50 dark:bg-money-green-950 rounded-lg">
              <div className="font-medium text-money-green-700 dark:text-money-green-300">🎯 Goal Tracking</div>
              <div className="text-muted-foreground">Set and achieve your financial goals with AI guidance</div>
            </div>
            <div className="p-4 bg-money-green-50 dark:bg-money-green-950 rounded-lg">
              <div className="font-medium text-money-green-700 dark:text-money-green-300">🤖 AI Assistant</div>
              <div className="text-muted-foreground">Get personalized financial advice and recommendations</div>
            </div>
          </div>
        </div>

        <Button onClick={handleGetStarted} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          Start Using FinAI
        </Button>

        <OnboardingStepper currentStep={5} totalSteps={5} />
      </CardContent>
    </Card>
  )
}
