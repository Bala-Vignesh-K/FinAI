"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { HeroIllustration } from "@/components/onboarding/hero-illustration"
import Link from "next/link"

export default function WelcomePage() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center text-3xl font-bold text-money-green-600 dark:text-money-green-400">
          Welcome to FinAI
        </CardTitle>
        <CardDescription className="text-center text-lg">
          Your AI-powered financial companion for smarter money management
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="flex justify-center">
          <HeroIllustration />
        </div>

        <div className="space-y-4 text-center">
          <h3 className="text-xl font-semibold">Get Started in Minutes</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-muted-foreground">
            <div className="space-y-2">
              <div className="w-8 h-8 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center mx-auto">
                <span className="text-money-green-600 dark:text-money-green-400 font-semibold">1</span>
              </div>
              <p>Verify your email</p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center mx-auto">
                <span className="text-money-green-600 dark:text-money-green-400 font-semibold">2</span>
              </div>
              <p>Connect your Gmail</p>
            </div>
            <div className="space-y-2">
              <div className="w-8 h-8 bg-money-green-100 dark:bg-money-green-900 rounded-full flex items-center justify-center mx-auto">
                <span className="text-money-green-600 dark:text-money-green-400 font-semibold">3</span>
              </div>
              <p>Start tracking finances</p>
            </div>
          </div>
        </div>

        <Button asChild className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          <Link href="/onboarding/step-2">Get Started</Link>
        </Button>

        <OnboardingStepper currentStep={1} totalSteps={5} />
      </CardContent>
    </Card>
  )
}
