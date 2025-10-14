"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from "@/components/ui/card"
import { OnboardingStepper } from "@/components/onboarding/onboarding-stepper"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ThemeToggle } from "@/components/theme-toggle-button"

export default function WelcomePage() {
  const router = useRouter()
  const [currentFeatureIndex, setCurrentFeatureIndex] = useState(0)
  const [mounted, setMounted] = useState(false)

  const features = [
    { emoji: "📊", title: "Smart Tracking", description: "Auto-categorize expenses" },
    { emoji: "🎯", title: "Goal Setting", description: "Track financial goals" },
    { emoji: "💡", title: "AI Insights", description: "Get personalized recommendations" },
    { emoji: "🔒", title: "Secure", description: "Your data is encrypted and private" },
  ]

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentFeatureIndex((prev) => (prev + 1) % features.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [features.length])

  const handleGetStarted = () => {
    router.push("/onboarding/step-2")
  }

  if (!mounted) {
    return null
  }

  return (
    <Card className="w-full border-0 bg-transparent shadow-none">
      <CardHeader className="pb-0 sm:pb-1 relative">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        <div className="flex justify-center -mt-10 sm:-mt-12">
          <img src="/moneypal-logo.png" alt="MoneyPal" className="w-36 sm:w-44 h-auto -mb-12 sm:-mb-14" />
        </div>
        <CardDescription className="text-center text-sm sm:text-base">
          Your AI personal finance assistant
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 sm:space-y-2 px-4 sm:px-6">
        <div className="flex justify-center py-0 sm:py-1">
          <div
            className="scale-75 sm:scale-100 w-full h-auto max-w-[280px] sm:max-w-[300px] aspect-square rounded-lg bg-cover bg-center bg-no-repeat"
            style={{
              backgroundImage:
                "url('https://hebbkx1anhila5yf.public.blob.vercel-storage.com/hand-drawn-frugality-illustration-AFRtPUr32rUJPT4kF7wdpXmw9WOfXA.png')",
              minHeight: "280px",
            }}
            role="img"
            aria-label="Financial management illustration showing a person with piggy bank and dollar coins"
          />
        </div>

        <div className="space-y-1 sm:space-y-2">
          <div className="flex items-center justify-center py-2">
            <div className="relative w-full max-w-xs overflow-hidden rounded-lg bg-gradient-to-br from-money-green-50 via-white to-money-green-50/50 dark:from-money-green-950/30 dark:via-gray-900 dark:to-money-green-950/20 border border-money-green-200/40 dark:border-money-green-700/30 shadow-lg backdrop-blur-sm">
              {/* Animated background gradient */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-money-green-100/20 to-transparent dark:via-money-green-800/10 animate-pulse" />

              <div className="relative flex flex-col items-center justify-center py-3 px-4">
                <div className="text-center space-y-1">
                  <div className="text-2xl transform transition-all duration-700 ease-in-out hover:scale-110 text-gray-800 dark:text-white">
                    {features[currentFeatureIndex].emoji}
                  </div>

                  <h3 className="font-bold text-sm text-money-green-700 dark:text-money-green-300 transition-all duration-700 ease-in-out">
                    {features[currentFeatureIndex].title}
                  </h3>

                  <p className="text-xs text-gray-600 dark:text-gray-300 transition-all duration-700 ease-in-out">
                    {features[currentFeatureIndex].description}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 sm:pt-3">
          <OnboardingStepper currentStep={1} totalSteps={5} />
        </div>
      </CardContent>
      <CardFooter className="pt-1 sm:pt-2 flex flex-col gap-4">
        <Button onClick={handleGetStarted} className="w-full bg-money-green-500 hover:bg-money-green-600 text-white">
          Get Started
        </Button>
        <Link
          href="/privacy-policy"
          className="text-xs text-muted-foreground hover:text-money-green-600 dark:hover:text-money-green-400 underline text-center px-1"
        >
          Privacy Policy
        </Link>
      </CardFooter>
    </Card>
  )
}
