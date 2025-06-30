"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function SalaryPage() {
  const [showWarning, setShowWarning] = useState(false)

  const handleSkip = () => {
    setShowWarning(true)
    // Optionally, auto-proceed after a delay or let user click continue again
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center text-2xl font-bold">Financial Snapshot</CardTitle>
        <CardDescription className="text-center">Help us understand your finances better (optional).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="salaryDay">Salary Day (e.g., 1st, 5th, last day)</Label>
          <Input id="salaryDay" type="text" placeholder="e.g., 5" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="salaryAmount">Monthly Salary Amount (₹)</Label>
          <Input id="salaryAmount" type="number" placeholder="e.g., 50000" />
        </div>
        {showWarning && (
          <Alert
            variant="default"
            className="bg-yellow-50 border-yellow-200 dark:bg-yellow-900/30 dark:border-yellow-700/50"
          >
            <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <AlertDescription className="text-yellow-700 dark:text-yellow-300">
              Forecasts may be less accurate without this information.
            </AlertDescription>
          </Alert>
        )}
        <OnboardingStepper currentStep={4} totalSteps={5} />
      </CardContent>
      <CardFooter className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
        <Button
          variant="outline"
          onClick={handleSkip}
          className="w-full sm:w-auto bg-background text-foreground hover:bg-accent"
        >
          Skip
        </Button>
        <Button asChild className="w-full sm:flex-1 bg-money-green-500 hover:bg-money-green-600 text-white">
          <Link href="/onboarding/step-5">Continue</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
