"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ListChecks, Target, Zap } from "lucide-react"
import Link from "next/link"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"

export default function WelcomePage() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-center text-2xl font-bold text-money-green-600 dark:text-money-green-400">
          Welcome to FinAI!
        </CardTitle>
        <p className="text-center text-muted-foreground">Your smart financial companion.</p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="aspect-video bg-muted rounded-lg flex items-center justify-center my-4">
          <p className="text-muted-foreground text-sm">Minimal Hero Illustration</p>
        </div>
        <ul className="space-y-3 text-foreground">
          {[
            {
              icon: <ListChecks className="h-5 w-5 text-money-green-500" />,
              text: "360° money view: See all your finances in one place.",
            },
            {
              icon: <Target className="h-5 w-5 text-money-green-500" />,
              text: "Personal roadmap: Achieve your financial goals faster.",
            },
            {
              icon: <Zap className="h-5 w-5 text-money-green-500" />,
              text: "Gentle nudges: Stay on track with smart reminders.",
            },
          ].map((item, index) => (
            <li key={index} className="flex items-start space-x-3">
              {item.icon}
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
        <OnboardingStepper currentStep={1} totalSteps={5} />
      </CardContent>
      <CardFooter>
        <Button asChild className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          <Link href="/onboarding/step-2">Continue</Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
