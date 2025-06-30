"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, PartyPopper } from "lucide-react"
import Link from "next/link"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"

export default function AllSetPage() {
  return (
    <Card className="w-full text-center">
      <CardHeader>
        <div className="flex justify-center mb-4">
          <PartyPopper className="h-16 w-16 text-money-green-500" />
        </div>
        <CardTitle className="text-2xl font-bold">You're All Set!</CardTitle>
        <CardDescription>Your FinAI profile is ready. Let's start managing your finances smartly.</CardDescription>
      </CardHeader>
      <CardContent>
        <CheckCircle2 className="h-20 w-20 text-money-green-500 mx-auto my-6" />
        <OnboardingStepper currentStep={5} totalSteps={5} />
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          <Link href="/dashboard">Go to Dashboard</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
